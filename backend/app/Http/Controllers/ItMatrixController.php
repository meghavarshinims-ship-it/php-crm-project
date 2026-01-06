<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Company;
use App\Models\Tenant\Employee;
use App\Services\TenantService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\JsonResponse;

class ItMatrixController extends Controller
{
    protected TenantService $tenantService;

    public function __construct(TenantService $tenantService)
    {
        $this->tenantService = $tenantService;
    }

    /**
     * Authenticate user by Company Name, Email, and Password.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function login(Request $request): JsonResponse
    {
        // 1. Validate Input
        $validator = Validator::make($request->all(), [
            'company_name' => 'required|string',
            'email' => 'required|string', // Could be email or username
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $companyName = $request->input('company_name');
        $email = $request->input('email');
        $password = $request->input('password');

        // 2. Find Company by Name (Master DB)
        $company = Company::where('name', $companyName)->first();

        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found'
            ], 404);
        }

        try {
            // 3. Switch to Tenant Database
            $this->tenantService->switchToTenantDatabase($company);

            // 4. Find User in Tenant Database
            // Check against username or work_email
            $employee = Employee::where(function ($query) use ($email) {
                $query->where('username', $email)
                      ->orWhere('work_email', $email);
            })->first();

            // 5. Verify User and Password
            if (!$employee || !Hash::check($password, $employee->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid credentials'
                ], 401);
            }

            if (!$employee->is_active) {
                return response()->json([
                    'success' => false,
                    'message' => 'Account is inactive'
                ], 403);
            }

            // 6. Generate Token
            $token = $employee->createToken('it-matrix-auth-token')->plainTextToken;

            // Load role/permissions if needed (optional, keeping it simple as per request)
            // $employee->load(['role.permissions']); 

            return response()->json([
                'success' => true,
                'message' => 'Login successful',
                'data' => [
                    'token' => $token,
                    'user' => [
                        'id' => $employee->id,
                        'name' => $employee->first_name . ' ' . $employee->last_name,
                        'email' => $employee->work_email,
                        'company_id' => $company->id,
                        'company_name' => $company->name,
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Import Matrix - validates token and returns user info.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function importMatrix(Request $request): JsonResponse
    {
        // 1. Validate Input (Company Name is required to identify the Tenant DB)
        $validator = Validator::make($request->all(), [
            'company_name' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $companyName = $request->input('company_name');

        try {
            // 2. Find Company (Master DB)
            $company = Company::where('name', $companyName)->first();

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            // 3. Switch to Tenant Database
            $this->tenantService->switchToTenantDatabase($company);

            // 4. Verify Identity via Sanctum Token
            // Since we are now connected to the Tenant DB, Sanctum can find the token in the tenant's personal_access_tokens table.
            $user = auth()->guard('sanctum')->user();

            if (!$user) {
                // Fallback: Try manually retrieving token from header if guard fails context switch
                $token = $request->bearerToken();
                if ($token) {
                    $accessToken = \Laravel\Sanctum\PersonalAccessToken::findToken($token);
                    if ($accessToken) {
                         $user = $accessToken->tokenable;
                    }
                }
            }

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated'
                ], 401);
            }

            // 5. Return Success with User Info
            return response()->json([
                'success' => true,
                'message' => 'Import Matrix initialized successfully',
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->first_name . ' ' . $user->last_name,
                        'email' => $user->work_email,
                        'company_name' => $company->name
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Operation failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
