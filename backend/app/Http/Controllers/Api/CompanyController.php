<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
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

           // $subdomain = $request->header('X-Tenant');
            $subdomain = explode('.', $request->getHost())[0];

            if ($subdomain !== 'crm' && $subdomain !== 'localhost') {
                return response()->json(['message' => 'You can not register company'], 400);
            }

            $companyData = $request->only(['name', 'email', 'phone', 'address','subdomain']);
            $userData = $request->only(['name', 'email', 'password']);

            $result = $this->tenantService->createCompanyWithTenant($companyData, $userData);

            //Send welcome email
            SendCompanyRegistrationWelcomeJob::dispatch($result['company'], $result['user']);



            return response()->json([
                'success' => true,
                'message' => 'Company registered successfully',
                'data' => [
                    'company' => [
                        'id' => $result['company']->id,
                        'name' => $result['company']->name,
                        'subdomain' => $result['company']->subdomain,
                        'subdomain_url' => $result['company']->subdomain_url
                    ],
                    'user' => [
                        'id' => $result['user']->id,
                        'name' => $result['user']->name,
                        'email' => $result['user']->email,
                        'role' => $result['user']->role
                    ]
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

    public function checkSubdomain(string $subdomain): JsonResponse
    {
        $exists = \App\Models\Company::where('subdomain', $subdomain)->exists();

        return response()->json([
            'available' => !$exists,
            'subdomain' => $subdomain
        ]);
    }
}
