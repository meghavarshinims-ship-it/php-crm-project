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
    /**
     * Get Edifice Auth URL from environment
     */
    private function getEdificeAuthUrl()
    {
        $baseUrl = config('services.edifice.base_url', env('EDIFICE_BASE_URL', 'https://betaapp.edificecms.net'));
        $endpoint = config('services.edifice.auth_endpoint', env('EDIFICE_AUTH_ENDPOINT', '/ajax/ajax-auth.php'));
        
        return rtrim($baseUrl, '/') . $endpoint;
    }

    /**
     * Get Edifice Dashboard URL from environment
     */
    private function getEdificeDashboardUrl()
    {
        $baseUrl = config('services.edifice.base_url', env('EDIFICE_BASE_URL', 'https://betaapp.edificecms.net'));
        $endpoint = config('services.edifice.dashboard_endpoint', env('EDIFICE_DASHBOARD_ENDPOINT', '/sso/index.php'));
        
        return rtrim($baseUrl, '/') . $endpoint;
    }

    /**
     * Create Edifice account for the authenticated employee
     */
    public function createAccount()
    {
        try {
            // Get logged in user
            $authUser = auth()->user();
            $user = null;
            
            // Get the employee record
            if (!empty($authUser->email)) {
                $user = Employee::where('work_email', $authUser->email)->first();
            } else if (!empty($authUser->work_email)) {
                $user = Employee::where('work_email', $authUser->work_email)->first();
            }
            
            // If no employee found, use the authenticated user directly
            if (!$user) {
                $user = $authUser;
            }
           
            $company = Company::first();

            if (empty($user)) {
                return apiResponse(401, 'User Not Found', []);
            }
            if ($user->first_name == null && $user->last_name == null) {
                return apiResponse(401, 'User First Name and Last Name Not Found', []);
            }
            if ($user->work_email == null && $user->email == null) {
                return apiResponse(401, 'User Work Email Not Found', []);
            }
            if ($user->mobile_no == null) {
                return apiResponse(401, 'User Mobile No Not Found', []);
            }

            // Check if account already exists for this specific employee
            $currentStatus = Integration::getEdificeAccountStatusForUser($user->id);

            if ($currentStatus === 'created') {
                $credentials = Integration::getEdificeCredentialsForUser($user->id);
                return apiResponse(409, 'Edifice account already exists for this employee', [
                    'status' => $currentStatus,
                    'credentials' => $credentials,
                    'employee_id' => $user->id,
                    'sso_url' => $this->getEdificeDashboardUrl().'?u_id='.($credentials['external_id'] ?? null)
                ]);
            }

            // If status is 'disconnected', just update to 'created' and return success
            if ($currentStatus === 'disconnected') {
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'account_status', 
                    'created', 
                    $user->id
                );
                
                return apiResponse(200, 'Edifice account reconnected successfully', [
                    'status' => 'created',
                    'employee_id' => $user->id,
                    'credentials' => Integration::getEdificeCredentialsForUser($user->id)
                ]);
            }
            
            // Get user email (work_email or email)
            $userEmail = $user->work_email ?? $user->email;
            
            // Prepare payload for Edifice API
            $payload = [
                'companyName' => $company->name,
                'name' => $user->first_name.' '.$user->last_name,
                'email' => $userEmail,
                'countryCode' => '91',
                'phone' => $user->mobile_no,
                'password' => 'Test@123',
                'submit' => 'ApiSignup'
            ];

            // Remove test payload for production
            // $payload = [
            //     'companyName' => 'test',
            //     'name' => 'test',
            //     'email' => '4bestt5532@gmail.com',
            //     'countryCode' => '91',
            //     'phone' => '422153367890',
            //     'password' => 'Test@123',
            //     'submit' => 'ApiSignup'
            // ];

            Log::info('Creating Edifice account for employee', [
                'employee_id' => $user->id,
                'email' => $userEmail,
                'company_name' => $company->name,
                'auth_url' => $this->getEdificeAuthUrl()
            ]);

            // Set initial status as pending for this specific employee
            Integration::setValueForUser(
                Integration::PROVIDER_EDIFICE, 
                'account_status', 
                'pending', 
                $user->id
            );

            // Make API call to Edifice using dynamic URL
            $response = Http::asForm()->post($this->getEdificeAuthUrl(), $payload);

            if (!$response->successful()) {
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'error_message', 
                    $response->body(), 
                    $user->id
                );

                return apiResponse(400, 'Failed to create Edifice account', [
                    'error' => $response->body(),
                    'employee_id' => $user->id
                ]);
            }

            $edificeResponse = $response->json();
            Log::info('Edifice Response for employee', [
                'employee_id' => $user->id,
                'response' => $edificeResponse
            ]);

            // Check Edifice response for error
            if (isset($edificeResponse['Error']) && $edificeResponse['Error'] === true) {
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'error_message', 
                    $edificeResponse['Msg'] ?? 'Unknown error', 
                    $user->id
                );
                
                return apiResponse(400, 'Failed to create Edifice account', [
                    'error' => $edificeResponse['Msg'] ?? 'Unknown error',
                    'employee_id' => $user->id,
                    'edifice_response' => $edificeResponse
                ]);
            }

            // Extract external ID from response
            $externalId = null;
            if (isset($edificeResponse['data']['u_id'])) {
                $externalId = $edificeResponse['data']['u_id'];
            } elseif (isset($edificeResponse['u_id'])) {
                $externalId = $edificeResponse['u_id'];
            }

            if (!$externalId) {
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'error_message', 
                    'No user ID returned from Edifice API', 
                    $user->id
                );
                
                Log::error('No external ID found in Edifice response', [
                    'employee_id' => $user->id,
                    'response' => $edificeResponse
                ]);
                
                return apiResponse(400, 'Failed to create Edifice account', [
                    'error' => 'No user ID returned from Edifice API',
                    'employee_id' => $user->id,
                    'edifice_response' => $edificeResponse
                ]);
            }

            // Save credentials for this specific employee
            $credentials = [
                'companyName' => $company->name,
                'name' => $user->first_name.' '.$user->last_name,
                'email' => $userEmail,
                'countryCode' => '91',
                'phone' => $user->mobile_no,
                'account_status' => 'created',
                'external_id' => $externalId,
                'employee_id' => $user->id,
                'created_at' => now()->toISOString(),
                'edifice_response' => json_encode($edificeResponse),
            ];

            Integration::setEdificeCredentialsForUser($credentials, $user->id);

            Log::info('Edifice account created successfully for employee', [
                'employee_id' => $user->id,
                'email' => $userEmail,
                'external_id' => $externalId
            ]);

            return apiResponse(201, 'Edifice account created successfully', [
                'status' => 'created',
                'employee_id' => $user->id,
                'external_id' => $externalId,
                'edifice_response' => $edificeResponse,
                'sso_url' => $this->getEdificeDashboardUrl().'?u_id='.$externalId
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to create Edifice account for employee', [
                'employee_id' => $user->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            if (isset($user) && $user->id) {
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_EDIFICE, 
                    'error_message', 
                    $e->getMessage(), 
                    $user->id
                );
            }

            return apiResponse(500, 'Failed to create Edifice account', [
                'error' => $e->getMessage(),
                'employee_id' => $user->id ?? null
            ]);
        }
    }

    /**
     * Get Edifice account status for the authenticated employee
     */
    public function getStatus()
    {
        try {
            $authUser = auth()->user();
            $user = null;
            
            // Get the employee record
            if (!empty($authUser->email)) {
                $user = Employee::where('work_email', $authUser->email)->first();
            } else if (!empty($authUser->work_email)) {
                $user = Employee::where('work_email', $authUser->work_email)->first();
            }
            
            // If no employee found, use the authenticated user directly
            if (!$user) {
                $user = $authUser;
            }

            if (!$user) {
                return apiResponse(401, 'User not found', []);
            }

            // Check if account exists for this specific employee
            $exists = Integration::isEdificeAccountCreatedForUser($user->id);
            
            if (!$exists) {
                return apiResponse(200, 'Edifice account does not exist for this employee', [
                    'exists' => false,
                    'employee_id' => $user->id,
                    'status' => null,
                    'data' => null
                ]);
            }

            $status = Integration::getEdificeAccountStatusForUser($user->id);
            $credentials = Integration::getEdificeCredentialsForUser($user->id);

            return apiResponse(200, 'Edifice account status retrieved', [
                'exists' => true,
                'employee_id' => $user->id,
                'status' => $status,
                'data' => $credentials,
                'sso_url' => $this->getEdificeDashboardUrl().'?u_id='.($credentials['external_id'] ?? null)
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Disconnect Edifice account for the authenticated employee
     */
    public function disconnect()
    {
        try {
            $authUser = auth()->user();
            $user = null;
            
            // Get the employee record
            if (!empty($authUser->email)) {
                $user = Employee::where('work_email', $authUser->email)->first();
            } else if (!empty($authUser->work_email)) {
                $user = Employee::where('work_email', $authUser->work_email)->first();
            }
            
            // If no employee found, use the authenticated user directly
            if (!$user) {
                $user = $authUser;
            }

            if (!$user) {
                return apiResponse(401, 'User not found', []);
            }

            // Check if account exists for this specific employee
            if (!Integration::isEdificeAccountCreatedForUser($user->id)) {
                return apiResponse(404, 'No Edifice account found to disconnect for this employee', [
                    'exists' => false,
                    'employee_id' => $user->id
                ]);
            }

            Log::info('Disconnecting Edifice account for employee', [
                'employee_id' => $user->id
            ]);

            // Update status to disconnected for this specific employee
            Integration::setValueForUser(
                Integration::PROVIDER_EDIFICE, 
                'account_status', 
                'disconnected', 
                $user->id
            );
            Integration::setValueForUser(
                Integration::PROVIDER_EDIFICE, 
                'disconnected_at', 
                now()->toISOString(), 
                $user->id
            );

            Log::info('Edifice account disconnected successfully for employee', [
                'employee_id' => $user->id
            ]);

            return apiResponse(200, 'Edifice account disconnected successfully', [
                'status' => 'disconnected',
                'employee_id' => $user->id,
                'disconnected_at' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to disconnect Edifice account for employee', [
                'employee_id' => $user->id ?? null,
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to disconnect Edifice account', [
                'error' => $e->getMessage(),
                'employee_id' => $user->id ?? null
            ]);
        }
    }

    /**
     * Get all Edifice accounts for admin (optional - for management)
     */
    public function getAllAccounts()
    {
        try {
            // Only allow admin users to view all accounts
            $authUser = auth()->user();
            if (!$authUser->hasRole('admin')) {
                return apiResponse(403, 'Access denied. Admin role required.', []);
            }

            $accounts = Integration::where('provider', Integration::PROVIDER_EDIFICE)
                ->where('key', 'account_status')
                ->with(['employee:id,first_name,last_name,work_email'])
                ->get()
                ->map(function ($integration) {
                    $credentials = Integration::getEdificeCredentialsForUser($integration->master_id);
                    return [
                        'employee_id' => $integration->master_id,
                        'employee' => $integration->employee,
                        'status' => $integration->value,
                        'credentials' => $credentials,
                        'sso_url' => isset($credentials['external_id']) 
                            ? $this->getEdificeDashboardUrl().'?u_id='.$credentials['external_id'] 
                            : null
                    ];
                });

            return apiResponse(200, 'All Edifice accounts retrieved', [
                'accounts' => $accounts,
                'total' => $accounts->count()
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }
}