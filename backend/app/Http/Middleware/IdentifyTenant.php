<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\Company;
use App\Helpers\MailConfigHelper;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

class IdentifyTenant
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->is('api/google-callback') || $request->is('api/webhooks/twilio/sms') || $request->is('api/outlook/callback') || $request->is('api/outlook/webhook')) {
            return $next($request);
        }

        if ($request->is('api/webhooks/twilio/*')) {
            $tenantIdentifier = $request->input('tenant'); // ✅ query param instead of route
            
            $request->attributes->set('requestIdentifier', $tenantIdentifier);

            $company = Company::where('identifier', $tenantIdentifier)->first();
            if ($company) {
                Config::set('database.connections.tenant.database', $company->database_name);
                DB::purge('tenant');
                DB::reconnect('tenant');

                MailConfigHelper::applyMailConfig();
            }

            return $next($request);
        }
        
        // First check for tenant in query parameter // hack for email tracking
        $requestIdentifier = $request->query('tenantname') ?? $request->query('tenant_id') ?? $request->header('x-tenant');
        
        // Log identification attempt
        \Illuminate\Support\Facades\Log::info('IdentifyTenant: Checking tenant', [
            'url' => $request->fullUrl(),
            'tenantname_query' => $request->query('tenantname'),
            'resolved_identifier' => $requestIdentifier
        ]);

        //$requestIdentifier = $request->header('x-tenant');

        // Routes to ignore tenant DB check
        $ignoreIdentifiers = ['sign-in', 'sign-up', 'forgot-password', 'reset-password'];

        // If the requestIdentifier matches any ignored identifier, skip tenant DB check
        if (in_array($requestIdentifier, $ignoreIdentifiers, true)) {
                return $next($request);
        }

        // Set default tenant if request comes from Postman and x-tenant is missing
        $userAgent = $request->header('User-Agent');
        if (
            (empty($requestIdentifier) || $requestIdentifier == 'localhost') &&
            $userAgent && str_contains(strtolower($userAgent), 'postman')
        ) {
            $requestIdentifier = env('DEFAULT_TENANT');
        }



        $request->attributes->set('requestIdentifier', $requestIdentifier);

        $firstCompany = Company::first();
        if (!$firstCompany) {
            return $next($request);
        }

        $company = Company::where('identifier', $requestIdentifier)->first();

        if (!$company) {
            //return response()->json(['message' => $requestIdentifier . ' Tenant not found.'], 404);
        } else {
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            MailConfigHelper::applyMailConfig();
        }

        return $next($request);
    }
}
