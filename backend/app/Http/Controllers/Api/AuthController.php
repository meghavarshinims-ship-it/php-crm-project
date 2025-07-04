<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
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
            return response()->json(['message' => 'Tenant header missing'], 400);
        }

        // 2. Find company in parent (master) database
        $company = Company::where('identifier', $identifier)->first();
        if (!$company) {
            return response()->json(['message' => 'Inactive or unknown tenant'], 403);
        }

        // Authenticate against parent database
        $user = User::where('company_id', $company->id)->first();

        if ($user && !$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Account is inactive'
            ], 401);
        }

        // Switch to tenant database
        $this->tenantService->switchToTenantDatabase($user->company);

        // Get tenant user data
        $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();

        if (!$tenantUser && (!$user && !Hash::check($credentials['password'], $user->password))) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials'
            ], 401);
        }

        if (!$tenantUser) {
            $tenantUser = Employee::where('username', $request->email)->first();
            if($tenantUser){
                $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
                $tenantUser->email = $tenantUser->work_email;
            }

        }

        if (!$tenantUser || !Hash::check($credentials['password'], $tenantUser->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials'
            ], 401);
        }

        if (!$tenantUser) {
            return response()->json([
                'success' => false,
                'message' => 'Tenant user not found'
            ], 404);
        }

        // Generate token for tenant user
        $token = $tenantUser->createToken('auth-token')->plainTextToken;

        // Set the tenant database connection dynamically

        Config::set('database.connections.tenant.database', $user->company->database_name);

        // Purge and reconnect to ensure the new DB is used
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
                    'id' => $user->company->id,
                    'name' => $user->company->name,
                    'identifier' => $user->company->identifier,
                    'company_url' => $user->company->identifier_url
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
}
