<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\Company;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

class IdentifyTenant
{
    public function handle(Request $request, Closure $next)
    {
        // Try to get identifier from Referer header
        $referer = $request->headers->get('referer');
        $requestIdentifier = null;

        if ($referer) {
            $host = parse_url($referer, PHP_URL_HOST);
            if ($host) {
                $parts = explode('.', $host);
                $requestIdentifier = $parts[0];
            }
        }

        // Fallback: use default tenant if on localhost or referer is missing
        if (!$requestIdentifier || $requestIdentifier == 'localhost') {
            $requestIdentifier = env('DEFAULT_TENANT');
        }

        $request->attributes->set('requestIdentifier', $requestIdentifier);

        if($requestIdentifier === 'crm' || $requestIdentifier === 'archescrm') {
            // If the identifier is 'crm', we can skip tenant identification
            return $next($request);
        }

        $firstCompany = Company::first();
        if(!$firstCompany){
            // If no companies exist, we can skip tenant identification
            return $next($request);
        }


        // Find the company/tenant by identifier
        $company = Company::where('identifier', $requestIdentifier)->first();

        if (!$company) {
            return response()->json(['message' => $requestIdentifier.' Tenant not found.'], 404);
        }else{
            // Set the tenant database connection dynamically
            Config::set('database.connections.tenant.database', $company->database_name);

            // Purge and reconnect to ensure the new DB is used
            DB::purge('tenant');
            DB::reconnect('tenant');
        }



        return $next($request);
    }
}
