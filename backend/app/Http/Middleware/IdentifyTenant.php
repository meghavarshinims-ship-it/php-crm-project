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
        // Extract subdomain (e.g., tenant1.example.com => tenant1)
        $host = $request->getHost();
        $parts = explode('.', $host);

        // Adjust this logic if you have more/less domain levels
        $subdomain = $parts[0];

        // Find the company/tenant by subdomain
        $company = Company::where('subdomain', $subdomain)->first();

        if (!$company) {
            return response()->json(['message' => 'Tenant not found.'], 404);
        }

        // Set the tenant database connection dynamically
        Config::set('database.connections.tenant.database', $company->database_name);

        // Purge and reconnect to ensure the new DB is used
        DB::purge('tenant');
        DB::reconnect('tenant');

        return $next($request);
    }
}
