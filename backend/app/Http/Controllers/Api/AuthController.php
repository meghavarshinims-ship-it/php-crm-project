<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CompanyProfileRequest;
use App\Http\Requests\LoginRequest;
use App\Models\Company;
use App\Models\Tenant\Employee;
use App\Models\User;
use App\Services\TenantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\PersonalAccessToken;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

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
        $identifier = $request->attributes->get('requestIdentifier');

        if (!$identifier) {
            return response()->json(['success' => false, 'message' => 'Tenant  missing'], 401);
        }
        //return response()->json(['success' => false, 'message' => $identifier], 400);
        // 1. Find company in parent (master) database
        $company = Company::where('identifier', $identifier)->first();
        if (!$company) {
            return response()->json(['success' => false, 'message' => $identifier . ' is inactive or unknown tenant'], 401);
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
            $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();
            // if ($tenantUser) {
            //     $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
            //     $tenantUser->email = $tenantUser->work_email;
            // }
        }

        if (!$user && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 401);
        }

        if (!$user?->is_active && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Account is inactive'], 401);
        }

        // 5. Check password
        if (!$tenantUser || !Hash::check($credentials['password'], $tenantUser->password)) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 401);
        }

        // 6. Generate token for tenant user
        $token = $tenantUser->createToken('auth-token')->plainTextToken;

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
                    'role' => $tenantUser->role,
                    'permissions' => $tenantUser->permissions
                ],
                'company' => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'identifier' => $company->identifier,
                    'company_url' => $company->identifier_url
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
}
