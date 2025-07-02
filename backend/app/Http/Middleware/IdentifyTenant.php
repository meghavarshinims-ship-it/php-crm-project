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
        // Try to get subdomain from Referer header
        $referer = $request->headers->get('referer');
        $requestSubdomain = null;

        if ($referer) {
            $host = parse_url($referer, PHP_URL_HOST);
            if ($host) {
                $parts = explode('.', $host);
                $requestSubdomain = $parts[0];
            }
        }

        // Fallback: use default tenant if on localhost or referer is missing
        if (!$requestSubdomain || $requestSubdomain == 'localhost') {
            $requestSubdomain = env('DEFAULT_TENANT');
        }

        $request->attributes->set('requestSubdomain', $requestSubdomain);

        if($requestSubdomain === 'crm' || $requestSubdomain === 'archescrm') {
            // If the subdomain is 'crm', we can skip tenant identification
            return $next($request);
        }

        $firstCompany = Company::first();
        if(!$firstCompany){
            // If no companies exist, we can skip tenant identification
            return $next($request);
        }


        // Find the company/tenant by subdomain
        $company = Company::where('subdomain', $requestSubdomain)->first();

        if (!$company) {
            return response()->json(['message' => $requestSubdomain.' Tenant not found.'], 404);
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
