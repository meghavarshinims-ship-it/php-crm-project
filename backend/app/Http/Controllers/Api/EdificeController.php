<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CreateEdificeAccountRequest;
use App\Models\Tenant\Company;
use App\Services\EdificeService;

class EdificeController extends Controller
{
    protected EdificeService $edificeService;

    public function __construct(EdificeService $edificeService)
    {
        $this->edificeService = $edificeService;
    }

    /**
     * Create Edifice account
     */
    public function createAccount()
    {
        try {
            // Get logged in user
            $user = auth()->user();
            $company = Company::first();

            if (!$company) {
                return apiResponse(401, 'Company Detail Not Found', []);
            }
            if ($company->name == null) {
                return apiResponse(401, 'Company Name Not Found', []);
            }
            if ($company->email == null) {
                return apiResponse(401, 'Company Email Not Found', []);
            }
            if ($company->country_code == null) {
                return apiResponse(401, 'Company Country Code Not Found', []);
            }
            if ($company->phone == null) {
                return apiResponse(401, 'Company Phone Not Found', []);
            }
            if ($user->first_name == null && $user->last_name == null) {
                return apiResponse(401, 'User Name Not Found', []);
            }

            // Prepare data for Edifice account creation
            $accountData = [
                'company_name' => $company->name,
                'name' => $user->first_name . ' ' . $user->last_name,
                'email' => $company->email,
                'country_code' => $company->country_code,
                'phone' => $company->phone,
                'password' => 'Test@123'
            ];



            $result = $this->edificeService->createAccount($accountData);

            if ($result['success']) {
                return apiResponse(201, $result['message'], $result['data']);
            } else {
                return apiResponse(400, $result['message'], $result['data'] ?? ['error' => $result['error'] ?? null]);
            }
        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get Edifice account status
     */
    public function getStatus()
    {
        try {
            $status = $this->edificeService->getAccountStatus();

            return apiResponse(200, $status['message'], [
                'exists' => $status['exists'],
                'status' => $status['status'],
                'data' => $status['data'] ?? null
            ]);
        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * SSO Login to Edifice
     */
    public function ssoLogin()
    {
        try {
            // Get logged in user and company
            $user = auth()->user();
            $company = Company::first();

            if (!$company) {
                return apiResponse(401, 'Company Detail Not Found', []);
            }

            if (!$company->email) {
                return apiResponse(401, 'Company Email Not Found', []);
            }

            // Prepare login data
            $loginData = [
                'email' => $company->email,
                'password' => 'Test@123', 
                'submit' => 'Login'
            ];

            $result = $this->edificeService->ssoLogin($loginData);

            return $result; 

        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }
}
