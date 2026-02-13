<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CompanyProfileRequest;
use App\Http\Requests\LoginRequest;
use App\Models\Company;
use App\Models\MasterEmployee;
use App\Models\Tenant\Company as TenantCompany;
use App\Models\Tenant\Employee;
use App\Models\User;
use App\Models\Timezone;
use App\Services\TenantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\PersonalAccessToken;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Models\Reseller;

class AuthController extends Controller
{
    protected TenantService $tenantService;

    public function __construct(TenantService $tenantService)
    {
        $this->tenantService = $tenantService;
    }
 
     
public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only(['email', 'password']);
        //$identifier = $request->attributes->get('requestIdentifier');
        // if (!$identifier) {
        //     return response()->json(['success' => false, 'message' => 'Tenant  missing'], 403);
        // }
        $masterAdminEmail = strtolower(env('MASTER_ADMIN_EMAIL', ''));
        $masterAdminPassword = env('MASTER_ADMIN_PASSWORD', '');
        $tokenName = env('MASTER_ADMIN_NAME', 'masteradmin');
        if ($masterAdminEmail && $masterAdminEmail === $request->email) {
        if(($masterAdminPassword==$credentials['password'])) {
            $masterAdminLogin = $this->check_masterAdminLogin($credentials);
              return $masterAdminLogin; 
        }else{
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }
        }
        // return response()->json(['success' => false, 'message' => 'Testing response'.$request->email], 403);
        $masterEmployee = MasterEmployee::where(function ($q) use ($request) {
            $q->where('username', $request->email)
              ->orWhere('work_email', $request->email);
        })->first();
        // If employee exists but is inactive, return explicit message
        if ($masterEmployee && !$masterEmployee->is_active) {
            return response()->json(['success' => false, 'message' => 'Your account is inactive'], 403);
        }
        // MasterEmployee is used only for retrieving company info and verifying existence.
        // It is NOT used for the main authentication session (Sanctum token is for Tenant/Employee).
        //$companyId = $masterEmployee ? $masterEmployee->company_id : null;
        $companyId = MasterEmployee::where('username', $request->email)
            ->orWhere('work_email', $request->email)
            ->where("is_active", 1)
            ->value('company_id');
       
        if (!$companyId) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }
        // 1. Find company in parent (master) database
        $company = Company::where('id', $companyId)->first();
        if (!$company) {
            return response()->json(['success' => false, 'message' => 'Company not found'], 403);
        }
        $chk_reseller=false;
       
        if($company->reseller_id){
        $is_reseller_chk = Reseller::where('id', $company->reseller_id)->first();
        if($request->email==$is_reseller_chk->email){ 
            $chk_reseller=true;
            }
        }   
        // 2. Find user in parent DB by email and company
        $user = User::where('company_id', $company->id)
            ->where(function ($q) use ($request) {
                $q->where('email', $request->email);
            })
            ->first();
        // 3. Switch to tenant database
        $this->tenantService->switchToTenantDatabase($company);
        
        // 4. Find tenant user by email or username
        // $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();
        $tenantUser =\App\Models\Tenant\Employee::where(function ($query) use ($request) {
            $query->where('username', $request->email)
                  ->orWhere('work_email', $request->email); // 👈 or condition inside same group
        })
        ->where('is_active', 1)
        ->first();
         
        if (!$tenantUser) {
            $tenantUser = \App\Models\Tenant\Employee::where('work_email', $request->email)->where("is_active", 1)->first();
        }
        if ($tenantUser && (class_basename($tenantUser) == class_basename(Employee::class))) {
            $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
            $tenantUser->email = $tenantUser->work_email;
        }
        if (!$tenantUser) {
            // $tenantUser = \App\Models\Tenant\Employee::where('username', $request->email)->first();
            // $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();
            // if ($tenantUser) {
            //     $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
            //     $tenantUser->email = $tenantUser->work_email;
            // }
        }
        if (!$user && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }
        if (!$user?->is_active && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Account is inactive'], 403);
        }
        // 5. Check password
        if (!$tenantUser || !Hash::check($credentials['password'], $tenantUser->password)) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }
        // 6. Generate token for tenant user
        $remember = $request->boolean('remember_me');

        return $this->buildAuthResponse($tenantUser, $company, $remember);
    }
 
    public function check_masterAdminLogin(array $credentials): ?JsonResponse
    {
    // Create simple token (no encryption)
        $token = base64_encode(Str::random(40) . time());

        return response()->json([
            'success' => true,
            'message' => 'Super Admin login successful',
            'data' => [
                'is_master_admin'=>true,
                'user' => [
                    'id' => 0,
                    'name' => env('MASTER_ADMIN_NAME', 'Master Admin'),
                    'email' => env('MASTER_ADMIN_EMAIL', ''),
                    'role' => ['name' => 'Master Admin'],
                    'permissions' => [''],
                ],
                'company' => [
                    'id' => time(),
                    'name' => 'admin',
                    'identifier' => 'admin',
                    'company_url' =>'',
                    "crm_type" => 'admin',
                    "logo" => '',
                    'reseller_id'=> 0,
                ],
                'token' => $token,
            ]
        ]);
    }
    
    public function loginOld(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only(['email', 'password']);
        $identifier = $request->attributes->get('requestIdentifier');

        if (!$identifier) {
            return response()->json(['success' => false, 'message' => 'Tenant  missing'], 403);
        }
        //return response()->json(['success' => false, 'message' => $identifier], 400);
        // 1. Find company in parent (master) database
        $company = Company::where('identifier', $identifier)->first();
        if (!$company) {
            return response()->json(['success' => false, 'message' => $identifier . ' is inactive or unknown tenant'], 403);
        }

        // 2. Find user in parent DB by email and company
        $user = User::where('company_id', $company->id)
            ->where(function ($q) use ($request) {
                $q->where('email', $request->email);
            })
            ->first();

        // 3. Switch to tenant database
        $this->tenantService->switchToTenantDatabase($company);

        // 4. Find tenant user by email or username
        // $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();
        $tenantUser = \App\Models\Tenant\Employee::where('username', $request->email)->first();

        if (!$tenantUser) {
            $tenantUser = \App\Models\Tenant\Employee::where('work_email', $request->email)->first();
        }

        if ($tenantUser && (class_basename($tenantUser) == class_basename(Employee::class))) {
            $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
            $tenantUser->email = $tenantUser->work_email;
        }

        if (!$tenantUser) {
            // $tenantUser = \App\Models\Tenant\Employee::where('username', $request->email)->first();
            // $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();
            // if ($tenantUser) {
            //     $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
            //     $tenantUser->email = $tenantUser->work_email;
            // }
        }

        if (!$user && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }

        if (!$user?->is_active && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Account is inactive'], 403);
        }

        // 5. Check password
        if (!$tenantUser || !Hash::check($credentials['password'], $tenantUser->password)) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }

        // 6. Generate token for tenant user
        $token = $tenantUser->createToken('auth-token')->plainTextToken;

        // Load role with permissions
        $tenantUser->load(['role.permissions']);

        // 7. Set the tenant database connection dynamically
        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'data' => [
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
                    // 'menu_access' => $this->getMenuAccess($user),
                    // 'feature_access' => $this->getFeatureAccess($user)
                ],
                'company' => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'identifier' => $company->identifier,
                    'company_url' => $company->identifier_url,
                    "crm_type" => $company->crm_type
                ],
                'token' => $token
            ]
        ]);
    }

     /**
     * Logout user and revoke token
     */
    public function logout(Request $request): JsonResponse
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Get the current access token
            $token = $request->bearerToken();

            if ($token) {
                // Find and delete the specific token
                $personalAccessToken = PersonalAccessToken::findToken($token);
                if ($personalAccessToken) {
                    $personalAccessToken->delete();
                }
            } else {
                // Fallback: delete current access token
                $request->user()->currentAccessToken()->delete();
            }

            // Log the logout activity (optional)
            \Log::info('User logged out', [
                'user_id' => $user->id,
                'email' => $user->email,
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Logged out successfully'
            ], 200);

        } catch (\Exception $e) {
            \Log::error('Logout error: ' . $e->getMessage(), [
                'user_id' => $request->user()?->id,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Logout failed',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }

    /**
     * Logout from all devices (revoke all tokens)
     */
    public function logoutAll(Request $request): JsonResponse
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Delete all tokens for this user
            $user->tokens()->delete();

            // Log the logout activity
            \Log::info('User logged out from all devices', [
                'user_id' => $user->id,
                'email' => $user->email,
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Logged out from all devices successfully'
            ], 200);

        } catch (\Exception $e) {
            \Log::error('Logout all error: ' . $e->getMessage(), [
                'user_id' => $request->user()?->id,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Logout from all devices failed',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }

    /**
     * Get current user info
     */
    public function me(Request $request): JsonResponse
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'permissions' => $user->permissions ?? [],
                    'email_verified_at' => $user->email_verified_at,
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                ]
            ], 200);

        } catch (\Exception $e) {
            \Log::error('Get user error: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to get user data',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }

    /**
     * Refresh token (optional - for token rotation)
     */
    public function refreshToken(Request $request): JsonResponse
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Delete old token
            $request->user()->currentAccessToken()->delete();

            // Create new token
            $token = $user->createToken('auth-token', ['*'])->plainTextToken;

            return response()->json([
                'success' => true,
                'message' => 'Token refreshed successfully',
                'data' => [
                    'token' => $token,
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'role' => $user->role,
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            \Log::error('Token refresh error: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Token refresh failed',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }

    public function updateProfile(CompanyProfileRequest $request): JsonResponse
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User not authenticated'
            ], 401);
        }

        // Capture original identifiers before any update
        $originalTenantEmail = $user->email ?? ($user->work_email ?? null);

        // 1) Update current authenticated user credentials (tenant) and mirror to master
        $userUpdate = [];
        if ($request->filled('name')) {
            $userUpdate['name'] = $request->name;
        }
        if ($request->filled('email')) {
            $userUpdate['email'] = $request->email;
        }
        
        if ($request->filled('password')) {
            if (!Hash::check($request->current_password, $user->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Current password is incorrect'
                ], 400);
            }
            $userUpdate['password'] = Hash::make($request->password);
        }

        if (!empty($userUpdate)) {
            // Update tenant user
            $user->update($userUpdate);

            // Update master user (mirror: find by company + previous email)
            try {
                $tenantCompany = \App\Models\Tenant\Company::query()->first();
                $masterCompany = $tenantCompany ? \App\Models\Company::find($tenantCompany->company_id) : null;

                if ($masterCompany) {
                    $masterUserQuery = \App\Models\User::where('company_id', $masterCompany->id);
                    if ($originalTenantEmail) {
                        $masterUserQuery->where('email', $originalTenantEmail);
                    }
                    $masterUser = $masterUserQuery->first();

                    if ($masterUser) {
                        $masterUser->update($userUpdate);
                    }
                }
            } catch (\Throwable $e) {
                // non-fatal, proceed
            }
        }

        // 2) Handle company fields (tenant-affecting): name, email, phone
        if ($request->filled('name') || $request->filled('email') || $request->filled('phone')) {
            if (($user->role ?? null) !== 'super_admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Only super admin can update company profile'
                ], 403);
            }

            // Resolve tenant company via tenant DB
            $tenantCompany = \App\Models\Tenant\Company::query()->first();
            if (!$tenantCompany) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            $companyUpdate = [];
            if ($request->filled('name')) {
                $companyUpdate['name'] = $request->name;
            }
            if ($request->filled('email')) {
                $companyUpdate['email'] = $request->email;
            }
            if ($request->filled('phone')) {
                $companyUpdate['phone'] = $request->phone;
            }

            // Update tenant company
            $tenantCompany->update($companyUpdate);

            // Update master company (mirror)
            $masterCompany = \App\Models\Company::find($tenantCompany->company_id);
            
            if ($masterCompany) {
                $masterCompany->update($companyUpdate);
            }
        }

        // Standardized response format
        return apiResponse(200, "Profile updated successfully", $user->fresh());
    }
    /**
     * Get menu items user can access
     */
    private function getMenuAccess($user): array
    {
        // Super admin gets all menus
        if ($user->isSuperAdmin()) {
            return [
                'dashboard' => true,
                'calendar' => true,
                'contacts' => true,
                'employees' => true,
                'opportunities' => true,
                'reports' => true,
                'sites' => true,
                'email_marketing' => true,
                'media_storage' => true,
                'reputation' => true,
                'settings' => true,
                'master_data' => true
            ];
        }

        // For other roles, check permissions
        return [
            'dashboard' => $user->canAccess('dashboard'),
            'calendar' => $user->canAccess('calendar'),
            'contacts' => $user->canAccess('contacts'),
            'employees' => $user->canAccess('employees'),
            'opportunities' => $user->canAccess('opportunities'),
            'reports' => $user->canAccess('reports'),
            'sites' => $user->canAccess('sites'),
            'email_marketing' => $user->canAccess('email_marketing'),
            'media_storage' => $user->canAccess('media_storage'),
            'reputation' => $user->canAccess('reputation'),
            'settings' => $user->canAccess('settings'),
            'master_data' => $user->canAccess('master_data')
        ];
    }

    /**
     * Get feature-level access permissions
     */
    private function getFeatureAccess($user): array
    {
        // Super admin gets all features
        if ($user->isSuperAdmin()) {
            return [
                'contacts' => [
                    'view' => true,
                    'create' => true,
                    'edit' => true,
                    'delete' => true,
                    'import' => true,
                    'export' => true,
                    'send_messages' => true,
                    'make_calls' => true
                ],
                'employees' => [
                    'view' => true,
                    'create' => true,
                    'edit' => true,
                    'delete' => true,
                    'terminate' => true
                ],
                'opportunities' => [
                    'view' => true,
                    'create' => true,
                    'edit' => true,
                    'delete' => true,
                    'import' => true,
                    'export' => true,
                    'reorder' => true
                ],
                'email_marketing' => [
                    'view' => true,
                    'create' => true,
                    'edit' => true,
                    'delete' => true,
                    'send' => true,
                    'templates' => true
                ],
                'settings' => [
                    'view' => true,
                    'edit' => true,
                    'business_profile' => true,
                    'employee_profile' => true
                ],
                'master_data' => [
                    'view' => true,
                    'edit' => true
                ]
            ];
        }

        // For other roles, check individual permissions
        return [
            'contacts' => [
                'view' => $user->canAccess('contacts', 'view'),
                'create' => $user->canAccess('contacts', 'create'),
                'edit' => $user->canAccess('contacts', 'edit'),
                'delete' => $user->canAccess('contacts', 'delete'),
                'import' => $user->canAccess('contacts', 'import'),
                'export' => $user->canAccess('contacts', 'export'),
                'send_messages' => $user->canAccess('contacts', 'send_messages'),
                'make_calls' => $user->canAccess('contacts', 'make_calls')
            ],
            'employees' => [
                'view' => $user->canAccess('employees', 'view'),
                'create' => $user->canAccess('employees', 'create'),
                'edit' => $user->canAccess('employees', 'edit'),
                'delete' => $user->canAccess('employees', 'delete'),
                'terminate' => $user->canAccess('employees', 'terminate')
            ],
            'opportunities' => [
                'view' => $user->canAccess('opportunities', 'view'),
                'create' => $user->canAccess('opportunities', 'create'),
                'edit' => $user->canAccess('opportunities', 'edit'),
                'delete' => $user->canAccess('opportunities', 'delete'),
                'import' => $user->canAccess('opportunities', 'import'),
                'export' => $user->canAccess('opportunities', 'export'),
                'reorder' => $user->canAccess('opportunities', 'reorder')
            ],
            'email_marketing' => [
                'view' => $user->canAccess('email_marketing', 'view'),
                'create' => $user->canAccess('email_marketing', 'create'),
                'edit' => $user->canAccess('email_marketing', 'edit'),
                'delete' => $user->canAccess('email_marketing', 'delete'),
                'send' => $user->canAccess('email_marketing', 'send'),
                'templates' => $user->canAccess('email_marketing', 'templates')
            ],
            'settings' => [
                'view' => $user->canAccess('settings', 'view'),
                'edit' => $user->canAccess('settings', 'edit'),
                'business_profile' => $user->canAccess('settings', 'business_profile'),
                'employee_profile' => $user->canAccess('settings', 'employee_profile')
            ],
            'master_data' => [
                'view' => $user->canAccess('master_data', 'view'),
                'edit' => $user->canAccess('master_data', 'edit')
            ]
        ];
    }

    /**
     * Magic Login via Signed URL
     */
    public function magicLogin(Request $request)
    {
        // 1. Validate signature is handled by middleware, but we double check params
        if (!$request->hasValidSignature()) {
            abort(403, 'Invalid or expired login link.');
        }

        $userId = $request->query('user_id');
        $companyId = $request->query('company_id');

        if (!$userId || !$companyId) {
            abort(400, 'Missing user or company information.');
        }

        // 2. Find Company & Switch DB
        $company = Company::find($companyId);
        if (!$company) {
            abort(404, 'Company not found.');
        }

        $this->tenantService->switchToTenantDatabase($company);

        // 3. Find Tenant User
        $tenantUser = \App\Models\Tenant\Employee::find($userId);
        if (!$tenantUser) {
             abort(404, 'User not found.');
        }

        // 4. Generate Token
        $token = $tenantUser->createToken('magic-login-token')->plainTextToken;

        // 5. Build Redirect URL to Frontend
        // Use FRONTEND_URL from env if set (for local dev), otherwise use company URL
        $frontendUrl = env('FRONTEND_URL') ? env('FRONTEND_URL') : $company->company_url;
        
        // Append token to query (Frontend must handle ?token=... to set auth)
        // IMPORTANT: URL-encode the token to prevent corruption of special characters
        $redirectUrl = rtrim($frontendUrl, '/') . '/sign-in?magic_token=' . urlencode($token) . '&tenant_id=' . $company->identifier;

        return redirect()->away($redirectUrl);
    }

    /**
     * Build standard auth response (reusable)
     */
    private function buildAuthResponse($tenantUser, $company, $remember = false): JsonResponse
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
             if ($is_reseller_chk && $tenantUser->email == $is_reseller_chk->email) {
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
                    ] : null,
                    'permissions' => $tenantUser->getPermissions(),
                    'preferred_language' => $tenantUser->preferred_language,
                    'timezone' => $tenantUser->timezonename ?? '',
                    'current_time' => \Carbon\Carbon::now($detectedTimezone)->format('Y-m-d H:i:s'),
                    'current_time_zone_name' => $detectedTimezone,
                    'country_code' => $detectedCountryCode,
                    'spendio_token' => $tenantUser->spendio_token,
                ],
                'company' => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'identifier' => $company->identifier,
                    'company_url' => $company->identifier_url,
                    "crm_type" => $company->crm_type,
                    "logo" => $tenantCompany->logo,
                    "fav_icon" => $tenantCompany->favicon,
                    'reseller_id' => $company->reseller_id ? $company->reseller_id : false,
                    'is_reseller' => $chk_reseller,
                    'survey_url' => $this->tenantService->getSurveyUrl($company, $tenantUser),
                    'tickets_url' => $this->tenantService->getTicketsUrl($company),
                    'timezone' => $tenantCompany->timezone?->name ?? '',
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

    /**
     * Get Magic Session Data (Frontend calls this after redirect)
     */
    public function getMagicSessionData(Request $request): JsonResponse
    {
        // Extract the magic token from Authorization header
        $token = $request->bearerToken();
        
        if (!$token) {
            return response()->json(['success' => false, 'message' => 'No token provided'], 401);
        }
        
        // Get tenant identifier
        $tenantIdentifier = $request->query('tenant_id') ?? $request->header('x-tenant');
        
        if (!$tenantIdentifier) {
            return response()->json(['success' => false, 'message' => 'Tenant identifier missing'], 400);
        }
        
        // Get the company from master DB
        $company = Company::where('identifier', $tenantIdentifier)->first();
        if (!$company) {
            return response()->json(['success' => false, 'message' => 'Company not found'], 404);
        }
        
        // Switch to tenant database to find the token
        $this->tenantService->switchToTenantDatabase($company);
        
        // Manually look up and verify the token
        if (strpos($token, '|') === false) {
            return response()->json(['success' => false, 'message' => 'Invalid token format'], 401);
        }
        
        [$tokenId, $tokenSecret] = explode('|', $token, 2);
        
        // Find the token record by ID using the tenant connection
        $accessToken = \App\Models\PersonalAccessToken::on('tenant')
            ->where('id', $tokenId)
            ->first();
        
        // Verify the token hash matches
        if ($accessToken && !hash_equals($accessToken->token, hash('sha256', $tokenSecret))) {
            $accessToken = null;
        }
        
        if (!$accessToken) {
            return response()->json(['success' => false, 'message' => 'Invalid or expired token'], 401);
        }
        
        // Get the user from the token
        $user = $accessToken->tokenable;
        
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User not found'], 404);
        }
        
        // Verify token is for magic login
        if ($accessToken->name !== 'magic-login-token') {
            return response()->json(['success' => false, 'message' => 'Invalid token type'], 401);
        }
        
        // Delete the magic token (one-time use)
        $accessToken->delete();
        
        // Get tenant company data
        $tenantCompany = TenantCompany::first();
        if (!$tenantCompany) {
            return response()->json(['success' => false, 'message' => 'Tenant context missing'], 500);
        }
        
        // Temporarily set default connection to tenant for Role/Permission queries
        $originalDefault = DB::getDefaultConnection();
        DB::setDefaultConnection('tenant');
        
        try {
            return $this->buildAuthResponse($user, $company, false);
        } finally {
            // Always restore default connection
            DB::setDefaultConnection($originalDefault);
        }
    }
}
