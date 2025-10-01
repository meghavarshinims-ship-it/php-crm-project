<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\Integration;
use App\Models\Tenant\Employee;
class EdificeController extends Controller
{
    const EDIFICE_AUTH_URL = 'https://betaapp.edificecms.net/ajax/ajax-auth.php';
    const EDIFICE_DASHBOARD_URL = 'https://betaapp.edificecms.net/sso/index.php';
    // live url : https://beta.edificecms.com/ajax/ajax-auth.php

    /**
     * Create Edifice account
     */
    public function createAccount()
    {
        try {
            // Get logged in user
            $user = auth()->user();
            
            if(!empty($user->email))
            {
                $user = Employee::where('work_email', $user->email)->first();
            }else if(!empty($user->work_email))
            {
                $user = Employee::where('work_email', $user->work_email)->first();
            }
           
            $company = Company::first();

            if (empty($user)) {
                return apiResponse(401, 'User Not Found', []);
            }
            if ($user->first_name == null && $user->last_name == null) {
                return apiResponse(401, 'User First Name and Last Name Not Found', []);
            }
            if ($user->work_email == null) {
                return apiResponse(401, 'User Work Email Not Found', []);
            }
            // if ($user->country_code == null) {
            //     return apiResponse(401, 'User Country Code Not Found', []);
            // }
            if ($user->mobile_no == null) {
                return apiResponse(401, 'User Mobile No Not Found', []);
            }


            // Check if account already exists
            $currentStatus = \App\Models\Tenant\Integration::getEdificeAccountStatus();

            if ($currentStatus === 'created') {
                $credentials = \App\Models\Tenant\Integration::getEdificeCredentials();
                return apiResponse(409, 'Edifice account already exists', [
                    'status' => $currentStatus,
                    'credentials' => $credentials,
                    'sso_url' => self::EDIFICE_DASHBOARD_URL.'?u_id='.$credentials['external_id'] ?? null
                ]);
            }

            // If status is 'disconnected', just update to 'created' and return success
            if ($currentStatus === 'disconnected') {
                \App\Models\Tenant\Integration::setValue(\App\Models\Tenant\Integration::PROVIDER_EDIFICE, 'account_status', 'created');
                return apiResponse(200, 'Edifice account reconnected successfully', [
                    'status' => 'created',
                    'credentials' => \App\Models\Tenant\Integration::getEdificeCredentials()
                ]);
            }
            
            // Prepare payload for Edifice API
            $payload = [
                'companyName' => $company->name,
                'name' => $user->first_name.' '.$user->last_name,
                'email' => $user->work_email,
                'countryCode' => '91',
                'phone' => $user->mobile_no,
                'password' => 'Test@123',
                'submit' => 'ApiSignup'
            ];

            $payload = [
                'companyName' => 'test',
                'name' => 'test',
                'email' => '2bestt5532@gmail.com',
                'countryCode' => '91',
                'phone' => '222153367890',
                'password' => 'Test@123',
                'submit' => 'ApiSignup'
            ];

            Log::info('Creating Edifice account', [
                'email' => $user->work_email,
                'company_name' => $company->name
            ]);

            // Set initial status as pending
            Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'pending');

            // Make API call to Edifice
            $response = Http::asForm()->post(self::EDIFICE_AUTH_URL, $payload);

            if (!$response->successful()) {
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'failed');
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'error_message', $response->body());

                return apiResponse(400, 'Failed to create Edifice account', [
                    'error' => $response->body()
                ]);
            }

            $edificeResponse = $response->json();
            Log::info('Edifice Response',$edificeResponse);
            // Check Edifice response for error
            if (isset($edificeResponse['Error']) && $edificeResponse['Error'] === true) {
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'failed');
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'error_message', $edificeResponse['Msg'] ?? 'Unknown error');
                
                return apiResponse(400, 'Failed to create Edifice account', [
                    'error' => $edificeResponse['Msg'] ?? 'Unknown error',
                    'edifice_response' => $edificeResponse
                ]);
            }
            $externalId = null;
            if (isset($edificeResponse['data']['u_id'])) {
                $externalId = $edificeResponse['data']['u_id'];
            } elseif (isset($edificeResponse['u_id'])) {
                $externalId = $edificeResponse['u_id'];
            }

            if (!$externalId) {
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'failed');
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'error_message', 'No user ID returned from Edifice API');
                
                Log::error('No external ID found in Edifice response', [
                    'response' => $edificeResponse
                ]);
                
                return apiResponse(400, 'Failed to create Edifice account', [
                    'error' => 'No user ID returned from Edifice API',
                    'edifice_response' => $edificeResponse
                ]);
            }

            // Save credentials in integrations table
            $credentials = [
                'companyName' => $company->name,
                'name' => $user->first_name.' '.$user->last_name,
                'email' => $user->work_email,
                'countryCode' => '91',
                'phone' => $user->mobile_no,
                'account_status' => 'created',
                'external_id' => $externalId,
                'created_at' => now()->toISOString(),
                'edifice_response' => json_encode($edificeResponse),

            ];

            Integration::setEdificeCredentials($credentials);

            Log::info('Edifice account created successfully', [
                'email' => $user->work_email,
                'external_id' => $externalId
            ]);

            return apiResponse(201, 'Edifice account created successfully', [
                'status' => 'created',
                'external_id' => $externalId,
                'edifice_response' => $edificeResponse,
                'sso_url' => self::EDIFICE_DASHBOARD_URL.'?u_id='.$externalId
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to create Edifice account', [
                'error' => $e->getMessage(),
                'email' => $company->email ?? null,
            ]);

            Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'failed');
            Integration::setValue(Integration::PROVIDER_EDIFICE, 'error_message', $e->getMessage());

            return apiResponse(500, 'Failed to create Edifice account', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Get Edifice account status
     */
    public function getStatus()
    {
        try {
            // Check if account exists
            $exists = Integration::isEdificeAccountCreated();
            
            if (!$exists) {
                return apiResponse(200, 'Edifice account does not exist', [
                    'exists' => false,
                    'status' => null,
                    'data' => null
                ]);
            }

            $status = Integration::getEdificeAccountStatus();
            $credentials = Integration::getEdificeCredentials();

            return apiResponse(200, 'Edifice account status retrieved', [
                'exists' => true,
                'status' => $status,
                'data' => $credentials,
                'sso_url' => self::EDIFICE_DASHBOARD_URL.'?u_id='.$credentials['external_id'] ?? null
            ]);
        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * Disconnect Edifice account
     */
    public function disconnect()
    {
        try {
            // Check if account exists
            if (!Integration::isEdificeAccountCreated()) {
                return apiResponse(404, 'No Edifice account found to disconnect', [
                    'exists' => false
                ]);
            }

            Log::info('Disconnecting Edifice account');

            // Update status to disconnected
            Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'disconnected');
            Integration::setValue(Integration::PROVIDER_EDIFICE, 'disconnected_at', now()->toISOString());

            // Optionally, you can also clear some credentials but keep the record for history
            // Integration::setValue(Integration::PROVIDER_EDIFICE, 'external_id', null);

            Log::info('Edifice account disconnected successfully');

            return apiResponse(200, 'Edifice account disconnected successfully', [
                'status' => 'disconnected',
                'disconnected_at' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to disconnect Edifice account', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to disconnect Edifice account', [
                'error' => $e->getMessage()
            ]);
        }
    }
}
