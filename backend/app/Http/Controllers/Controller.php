<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Routing\Controller as BaseController;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Models\Tenant\Company as TenantCompany;
use App\Models\Reseller;

class Controller extends BaseController
{
    use AuthorizesRequests, ValidatesRequests;

    /**
     * Build standard auth response (reusable)
     */
    protected function buildAuthResponse($tenantUser, $company, $remember = false): JsonResponse
    {
        // 1. Generate Token
        $expiresAt = $remember ? null : now()->addDay();
        $token = $tenantUser->createToken('auth-token', ['*'], $expiresAt)->plainTextToken;

        // 2. Load Relations
        $tenantUser->load(['role.permissions', 'timezone']);

        // 3. Ensure Tenant Connection & Get Tenant Company Info
        // Note: For 'login', this might already be set, but setting it ensures consistency across methods
        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');
        
        $tenantCompany = TenantCompany::with('timezone')->first();

        // 4. IP & Timezone Details
        $ipDetails = getLocationDetailsBasesOnIP(request()->ip());
        $detectedTimezone = $ipDetails['timezone'] ?? 'UTC';
        $detectedCountryCode = $ipDetails['country_code'] ?? '';

        // 5. Check Reseller (Master DB Logic)
        $chk_reseller = false;
        if ($company->reseller_id) {
            // We temporarily switch back or use master connection if Reseller is in master. 
            // Assuming Reseller is in master check cached or re-query if possible without breaking tenant context.
            // In original code, this was done BEFORE DB switch. 
            // Ideally we pass this in. For now, let's re-query using 'mysql' connection or existing object if relation loaded.
             $is_reseller_chk = Reseller::on('mysql')->where('id', $company->reseller_id)->first();
             // Note: $tenantUser->email corresponds to $request->email in login flow
             // Using tenantUser properties
             if ($is_reseller_chk && ($tenantUser->email == $is_reseller_chk->email || $tenantUser->work_email == $is_reseller_chk->email)) {
                 $chk_reseller = true;
             }
        }

        // 6. Generate and Store Spendio Token (if empty)
        if (empty($tenantUser->spendio_token)) {
            // Generate a unique, secure token for Spendio auto-login
            $spendioToken = base64_encode(Str::random(60) . '|' . $tenantUser->id . '|' . time());
            // Use direct DB query to bypass AuditableFieldsTrait and avoid saving virtual attributes
            DB::connection('tenant')->table('employees')
                ->where('id', $tenantUser->id)
                ->update(['spendio_token' => $spendioToken, 'updated_at' => now()]);
            $tenantUser->spendio_token = $spendioToken; // Update the model instance
        }

        $tenantService = app(\App\Services\TenantService::class);

        $response = response()->json([
            'success' => true,
            'message' => 'Login successful',
            'data' => [
                'is_master_admin' => false,
                'user' => [
                    'id' => $tenantUser->id,
                    'name' => $tenantUser->name,
                    'email' => $tenantUser->email,
                    'role' => $tenantUser->role ? [
                        'id' => $tenantUser->role->id,
                        'name' => $tenantUser->role->name,
                        'slug' => $tenantUser->role->slug,
                        //'permissions' => $tenantUser->role->permissions->pluck('name')->toArray()
                    ] : null,
                    'permissions' => $tenantUser->getPermissions(),
                    'preferred_language' => $tenantUser->preferred_language,
                    'timezone' => $tenantUser->timezone?->name ?? $detectedTimezone,
                    'current_time_zone_name' => $tenantUser->timezone?->name ?? $detectedTimezone, // Consistent naming
                    'country_code' => $tenantUser->country_code ?? $detectedCountryCode,
                    'spendio_token' => $tenantUser->spendio_token
                ],
                'company' => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'identifier' => $company->identifier,
                    'company_url' => $company->identifier_url,
                    "crm_type" => $company->crm_type,
                    "logo" => $tenantCompany->logo ?? null,
                    "fav_icon" => $tenantCompany->favicon ?? null,
                    'reseller_id' => $company->reseller_id ? $company->reseller_id : false,
                    'is_reseller' => $chk_reseller,
                    'survey_url' => $tenantService->getSurveyUrl($company, $tenantUser),
                    'tickets_url' => $tenantService->getTicketsUrl($company),
                    'timezone' => $tenantCompany->timezone?->name ?? $detectedTimezone,
                ],
                'token' => $token
            ]
        ]);

        if ($remember) {
             $cookie = cookie('auth_token', $token, 60 * 24 * 365, null, null, true, true);
             return $response->withCookie($cookie);
        }

        return $response;
    }
}
