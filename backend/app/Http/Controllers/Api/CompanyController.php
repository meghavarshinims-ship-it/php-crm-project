<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Hash;
use App\Http\Requests\CompanyRegistrationRequest;
use App\Services\TenantService;
use App\Jobs\SendCompanyRegistrationWelcomeJob;
use Illuminate\Http\JsonResponse;
use Exception;

class CompanyController extends Controller
{
    protected TenantService $tenantService;

    public function __construct(TenantService $tenantService)
    {
        $this->tenantService = $tenantService;
    }

    public function register(CompanyRegistrationRequest $request): JsonResponse
    {
        try {


            // $identifier = explode('.', $request->getHost())[0];

            // if ($identifier !== 'crm' && $identifier !== 'localhost') {
            //     return response()->json(['message' => 'You can not register company'], 400);
            // }

            $companyData = $request->only(['name', 'email', 'phone', 'address','identifier', 'country_code', 'crm_type']);
            $userData = $request->only(['name', 'email', 'password']);
            $employeeData = [
                "password" => Hash::make($request->password),
                "work_email" => $request->email,
                "username" => $request->identifier,
                "first_name" => ucfirst(strtolower($request->name)),
                "mobile_no" => $request->phone,
                "job_title" => "CEO"
            ];

            $result = $this->tenantService->createCompanyWithTenant($companyData, $userData, $employeeData);

            //Send welcome email
            SendCompanyRegistrationWelcomeJob::dispatch($result['company'], $result['user'], $result['employee']);



            return response()->json([
                'success' => true,
                'message' => 'Company registered successfully',
                'data' => [
                    'company' => [
                        'id' => $result['company']->id,
                        'name' => $result['company']->name,
                        'identifier' => $result['company']->identifier,
                        'company_url' => $result['company']->identifier_url,
                        "crm_type" => $result["company"]->crm_type
                    ],
                    'user' => [
                        'id' => $result['user']->id,
                        'name' => $result['user']->name,
                        'email' => $result['user']->email,
                        'role' => $result['user']->role
                    ],
                    "employee" => $result["employee"]
                ]
            ], 201);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Company registration failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function checkIdentifier(string $identifier): JsonResponse
    {
        $exists = \App\Models\Company::where('identifier', $identifier)->exists();

        return response()->json([
            'available' => !$exists,
            'identifier' => $identifier
        ]);
    }
}
