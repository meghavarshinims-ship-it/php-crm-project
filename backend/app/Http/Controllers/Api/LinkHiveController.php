<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\Employee;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\Integration;
class LinkHiveController extends Controller
{
    const LINKHIVE_AUTH_URL = 'https://demo.linqhive.com/api/user/register';
    const LINKHIVE_DASHBOARD_URL = 'https://demo.linqhive.com/api/sso';
    // live url : https://user.linqhive.com/api/register

    /**
     * Create LinkHive account
     */
    public function createAccount()
    {
        try {
            
            $user = auth()->user();
            
            if(!empty($user->email))
            {
                $user = Employee::where('work_email', $user->email)->first();
            }else if(!empty($user->work_email))
            {
                $user = Employee::where('work_email', $user->work_email)->first();
            }
            

            if (empty($user)) {
                return apiResponse(401, 'User Not Found', []);
            }
            if ($user->first_name == null && $user->last_name == null) {
                return apiResponse(401, 'User First Name and Last Name Not Found', []);
            }
            
            if ($user->work_email == null) {
                return apiResponse(401, 'User Work Email Not Found', []);
            }
            

            // Check if account already exists
            $currentStatus = \App\Models\Tenant\Integration::getLinkHiveAccountStatus();

            if ($currentStatus === 'created') {
                $credentials = \App\Models\Tenant\Integration::getLinkHiveCredentials();
                return apiResponse(409, 'LinkHive account already exists', [
                    'status' => $currentStatus,
                    'credentials' => $credentials,
                    'sso_url' => self::LINKHIVE_DASHBOARD_URL.'?id='.$credentials['external_id'] ?? null
                ]);
            }

            // If status is 'disconnected', just update to 'created' and return success
            if ($currentStatus === 'disconnected') {
                \App\Models\Tenant\Integration::setValue(\App\Models\Tenant\Integration::PROVIDER_LINKHIVE, 'account_status', 'created');
                $credentials = \App\Models\Tenant\Integration::getLinkHiveCredentials();
                return apiResponse(200, 'LinkHive account reconnected successfully', [
                    'status' => 'created',
                    'credentials' => $credentials,
                    'sso_url' => self::LINKHIVE_DASHBOARD_URL.'?id='.$credentials['external_id'] ?? null
                ]);
            }

            
            
            // Prepare payload for LinkHive API
            $payload = [
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $user->work_email,
                'password' => 'Test@123'
            ];

            // $payload = [
            //     'first_name' => 'John',
            //     'last_name' => 'Die',
            //     'email' => 'johndie5@gmail.com',
            //     'password' => 'Test@123'
            // ];

            Log::info('Creating LinkHive account', [
                'email' => $user->work_email
            ]);

            // Set initial status as pending
            Integration::setValue(Integration::PROVIDER_LINKHIVE, 'account_status', 'pending');

            // Make API call to LinkHive
            $response = Http::asForm()->post(self::LINKHIVE_AUTH_URL, $payload);

            if (!$response->successful()) {
                Integration::setValue(Integration::PROVIDER_LINKHIVE, 'account_status', 'failed');
                Integration::setValue(Integration::PROVIDER_LINKHIVE, 'error_message', $response->body());

                return apiResponse(400, 'Failed to create LinkHive account', [
                    'error' => $response->body()
                ]);
            }

            $linkHiveResponse = $response->json();

            // Check LinkHive response for error
            if (isset($linkHiveResponse['Error']) && $linkHiveResponse['Error'] === true) {
                Integration::setValue(Integration::PROVIDER_LINKHIVE, 'account_status', 'failed');
                Integration::setValue(Integration::PROVIDER_LINKHIVE, 'error_message', $linkHiveResponse['message'] ?? 'Unknown error');

                return apiResponse(400, 'Failed to create LinkHive account', [
                    'error' => $linkHiveResponse['message'] ?? 'Unknown error',
                    'link_hive_response' => $linkHiveResponse
                ]);
            }

            // Save credentials in integrations table
            $credentials = [
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $user->work_email,
                'account_status' => 'created',
                'external_id' => $linkHiveResponse['user_id'] ?? 0,
                'created_at' => now()->toISOString(),
                'link_hive_response' => json_encode($linkHiveResponse),
            ];

            Integration::setLinkHiveCredentials($credentials);

            Log::info('LinkHive account created successfully', [
                'email' => $user->work_email,
                'external_id' => $linkHiveResponse['user_id'] ?? null
            ]);

            return apiResponse(201, 'LinkHive account created successfully', [
                'status' => 'created',
                'external_id' => $linkHiveResponse['user_id'] ?? null,
                'link_hive_response' => $linkHiveResponse,
                'sso_url' => self::LINKHIVE_DASHBOARD_URL.'?id='.$linkHiveResponse['user_id'] ?? null
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to create LinkHive account', [
                'error' => $e->getMessage(),
                'email' => $company->email ?? null,
            ]);

            Integration::setValue(Integration::PROVIDER_LINKHIVE, 'account_status', 'failed');
            Integration::setValue(Integration::PROVIDER_LINKHIVE, 'error_message', $e->getMessage());

            return apiResponse(500, 'Failed to create LinkHive account', [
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
            $exists = Integration::isLinkHiveAccountCreated();
            
            if (!$exists) {
                return apiResponse(200, 'LinkHive account does not exist', [
                    'exists' => false,
                    'status' => null,
                    'data' => null
                ]);
            }

            $status = Integration::getLinkHiveAccountStatus();
            $credentials = Integration::getLinkHiveCredentials();

            return apiResponse(200, 'LinkHive account status retrieved', [
                'exists' => true,
                'status' => $status,
                'data' => $credentials,
                'sso_url' => self::LINKHIVE_DASHBOARD_URL.'?id='.$credentials['external_id'] ?? null
            ]);
        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * Disconnect LinkHive account
     */
    public function disconnect()
    {
        try {
            // Check if account exists
            if (!Integration::isLinkHiveAccountCreated()) {
                return apiResponse(404, 'No LinkHive account found to disconnect', [
                    'exists' => false
                ]);
            }

            Log::info('Disconnecting LinkHive account');

            // Update status to disconnected
            Integration::setValue(Integration::PROVIDER_LINKHIVE, 'account_status', 'disconnected');
            Integration::setValue(Integration::PROVIDER_LINKHIVE, 'disconnected_at', now()->toISOString());

            // Optionally, you can also clear some credentials but keep the record for history
            // Integration::setValue(Integration::PROVIDER_LINKHIVE, 'external_id', null);

            Log::info('LinkHive account disconnected successfully');

            return apiResponse(200, 'LinkHive account disconnected successfully', [
                'status' => 'disconnected',
                'disconnected_at' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to disconnect LinkHive account', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to disconnect LinkHive account', [
                'error' => $e->getMessage()
            ]);
        }
    }
}
