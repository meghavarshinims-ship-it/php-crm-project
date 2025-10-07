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
    protected $baseUrl;

    public function __construct()
    {
        $this->baseUrl = config('services.linkhive.base_url', env('LINKHIVE_BASE_URL', 'https://demo.linqhive.com'));
    }

    /**
     * Get LinkHive Auth URL from environment
     */
    private function getLinkHiveAuthUrl()
    {
        $endpoint = config('services.linkhive.auth_endpoint', env('LINKHIVE_AUTH_ENDPOINT', '/api/user/register'));
        return rtrim($this->baseUrl, '/') . $endpoint;
    }

    /**
     * Get LinkHive Dashboard URL from environment
     */
    private function getLinkHiveDashboardUrl()
    {
        $endpoint = config('services.linkhive.dashboard_endpoint', env('LINKHIVE_DASHBOARD_ENDPOINT', '/api/sso'));
        return rtrim($this->baseUrl, '/') . $endpoint;
    }

    /**
     * Get LinkHive Sync URL from environment
     */
    private function getLinkHiveSyncUrl()
    {
        $endpoint = config('services.linkhive.sync_endpoint', env('LINKHIVE_SYNC_ENDPOINT', '/api/get-user-links'));
        return rtrim($this->baseUrl, '/') . $endpoint;
    }

    /**
     * Create LinkHive account for the authenticated employee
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

            if (empty($user)) {
                return apiResponse(401, 'User Not Found', []);
            }
            if ($user->first_name == null && $user->last_name == null) {
                return apiResponse(401, 'User First Name and Last Name Not Found', []);
            }
            if ($user->work_email == null && $user->email == null) {
                return apiResponse(401, 'User Work Email Not Found', []);
            }

            // Check if account already exists for this specific employee
            $currentStatus = Integration::getLinkHiveAccountStatusForUser($user->id);

            if ($currentStatus === 'created') {
                $credentials = Integration::getLinkHiveCredentialsForUser($user->id);
                return apiResponse(409, 'LinkHive account already exists for this employee', [
                    'status' => $currentStatus,
                    'credentials' => $credentials,
                    'employee_id' => $user->id,
                    'sso_url' => $this->getLinkHiveDashboardUrl().'?id='.($credentials['external_id'] ?? null)
                ]);
            }

            // If status is 'disconnected', just update to 'created' and return success
            if ($currentStatus === 'disconnected') {
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'account_status', 
                    'created', 
                    $user->id
                );
                
                return apiResponse(200, 'LinkHive account reconnected successfully', [
                    'status' => 'created',
                    'employee_id' => $user->id,
                    'credentials' => Integration::getLinkHiveCredentialsForUser($user->id)
                ]);
            }

            // Get user email (work_email or email)
            $userEmail = $user->work_email ?? $user->email;
            
            // Prepare payload for LinkHive API
            $payload = [
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $userEmail,
                'password' => 'Test@123'
            ];

            // Remove test payload for production
            // $payload = [
            //     'first_name' => 'John',
            //     'last_name' => 'Die',
            //     'email' => 'johndie61@gmail.com',
            //     'password' => 'Test@123'
            // ];

            Log::info('Creating LinkHive account for employee', [
                'employee_id' => $user->id,
                'email' => $userEmail,
                'auth_url' => $this->getLinkHiveAuthUrl()
            ]);

            // Set initial status as pending for this specific employee
            Integration::setValueForUser(
                Integration::PROVIDER_LINKHIVE, 
                'account_status', 
                'pending', 
                $user->id
            );

            // Make API call to LinkHive using dynamic URL
            $response = Http::asForm()->post($this->getLinkHiveAuthUrl(), $payload);

            if (!$response->successful()) {
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'error_message', 
                    $response->body(), 
                    $user->id
                );

                return apiResponse(400, 'Failed to Create LinkHive Account', [
                    'error' => $response->body(),
                    'employee_id' => $user->id
                ]);
            }

            $linkHiveResponse = $response->json();
            Log::info('LinkHive Response for employee', [
                'employee_id' => $user->id,
                'response' => $linkHiveResponse
            ]);

            // Check LinkHive response for error
            if (isset($linkHiveResponse['Error']) && $linkHiveResponse['Error'] === true) {
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'error_message', 
                    $linkHiveResponse['message'] ?? 'Unknown error', 
                    $user->id
                );

                return apiResponse(400, 'Failed to Create LinkHive Account', [
                    'error' => $linkHiveResponse['message'] ?? 'Unknown error',
                    'employee_id' => $user->id,
                    'link_hive_response' => $linkHiveResponse
                ]);
            }

            // Extract external ID from response
            $externalId = $linkHiveResponse['user_id'] ?? null;

            if (!$externalId) {
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'error_message', 
                    'No user ID returned from LinkHive API', 
                    $user->id
                );
                
                Log::error('No external ID found in LinkHive response', [
                    'employee_id' => $user->id,
                    'response' => $linkHiveResponse
                ]);
                
                return apiResponse(400, 'Failed to Create LinkHive Account', [
                    'error' => 'No user ID returned from LinkHive API',
                    'employee_id' => $user->id,
                    'link_hive_response' => $linkHiveResponse
                ]);
            }

            // Save credentials for this specific employee
            $credentials = [
                'first_name' => $user->first_name ?? 'Unknown',
                'last_name' => $user->last_name ?? 'Unknown', 
                'email' => $userEmail,
                'account_status' => 'created',
                'external_id' => $externalId,
                'employee_id' => $user->id,
                'created_at' => now()->toISOString(),
                'link_hive_response' => json_encode($linkHiveResponse),
            ];

            Integration::setLinkHiveCredentialsForUser($credentials, $user->id);

            Log::info('LinkHive account created successfully for employee', [
                'employee_id' => $user->id,
                'email' => $userEmail,
                'external_id' => $externalId
            ]);

            return apiResponse(201, 'LinkHive account created successfully', [
                'status' => 'created',
                'employee_id' => $user->id,
                'external_id' => $externalId,
                'link_hive_response' => $linkHiveResponse,
                'sso_url' => $this->getLinkHiveDashboardUrl().'?id='.$externalId
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to Create LinkHive Account for employee', [
                'employee_id' => $user->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            if (isset($user) && $user->id) {
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'account_status', 
                    'failed', 
                    $user->id
                );
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'error_message', 
                    $e->getMessage(), 
                    $user->id
                );
            }

            return apiResponse(500, 'Failed to Create LinkHive Account', [
                'error' => $e->getMessage(),
                'employee_id' => $user->id ?? null
            ]);
        }
    }

    /**
     * Get LinkHive account status for the authenticated employee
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
            $exists = Integration::isLinkHiveAccountCreatedForUser($user->id);
            
            if (!$exists) {
                return apiResponse(200, 'LinkHive account does not exist for this employee', [
                    'exists' => false,
                    'employee_id' => $user->id,
                    'status' => null,
                    'data' => null
                ]);
            }

            $status = Integration::getLinkHiveAccountStatusForUser($user->id);
            $credentials = Integration::getLinkHiveCredentialsForUser($user->id);

            return apiResponse(200, 'LinkHive account status retrieved', [
                'exists' => true,
                'employee_id' => $user->id,
                'status' => $status,
                'data' => $credentials,
                'sso_url' => $this->getLinkHiveDashboardUrl().'?id='.($credentials['external_id'] ?? null)
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Disconnect LinkHive account for the authenticated employee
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
            if (!Integration::isLinkHiveAccountCreatedForUser($user->id)) {
                return apiResponse(404, 'No LinkHive account found to disconnect for this employee', [
                    'exists' => false,
                    'employee_id' => $user->id
                ]);
            }

            Log::info('Disconnecting LinkHive account for employee', [
                'employee_id' => $user->id
            ]);

            // Update status to disconnected for this specific employee
            Integration::setValueForUser(
                Integration::PROVIDER_LINKHIVE, 
                'account_status', 
                'disconnected', 
                $user->id
            );
            Integration::setValueForUser(
                Integration::PROVIDER_LINKHIVE, 
                'disconnected_at', 
                now()->toISOString(), 
                $user->id
            );

            Log::info('LinkHive account disconnected successfully for employee', [
                'employee_id' => $user->id
            ]);

            return apiResponse(200, 'LinkHive account disconnected successfully', [
                'status' => 'disconnected',
                'employee_id' => $user->id,
                'disconnected_at' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to disconnect LinkHive account for employee', [
                'employee_id' => $user->id ?? null,
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to disconnect LinkHive account', [
                'error' => $e->getMessage(),
                'employee_id' => $user->id ?? null
            ]);
        }
    }

    /**
     * Sync LinkHive profile and get user links for the authenticated employee
     */
    public function syncProfile()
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

            // Check if LinkHive account exists for this specific employee
            if (!Integration::isLinkHiveAccountCreatedForUser($user->id)) {
                return apiResponse(404, 'LinkHive account not found for this employee. Please create account first.', [
                    'exists' => false,
                    'employee_id' => $user->id
                ]);
            }

            $status = Integration::getLinkHiveAccountStatusForUser($user->id);
            if ($status !== 'created') {
                return apiResponse(400, 'LinkHive account is not active for this employee. Status: ' . $status, [
                    'status' => $status,
                    'employee_id' => $user->id
                ]);
            }

            // Get stored credentials for this specific employee
            $credentials = Integration::getLinkHiveCredentialsForUser($user->id);
            $externalId = $credentials['external_id'] ?? null;

            if (!$externalId) {
                return apiResponse(400, 'LinkHive external ID not found for this employee', [
                    'error' => 'External ID missing from stored credentials',
                    'employee_id' => $user->id
                ]);
            }

            // Prepare payload for LinkHive API
            $payload = [
                'id' => $externalId
            ];

            Log::info('Syncing LinkHive profile for employee', [
                'employee_id' => $user->id,
                'external_id' => $externalId,
                'sync_url' => $this->getLinkHiveSyncUrl()
            ]);

            // Make API call to LinkHive using dynamic URL
            $response = Http::post($this->getLinkHiveSyncUrl(), $payload);

            if (!$response->successful()) {
                return apiResponse(400, 'Failed to sync LinkHive profile', [
                    'error' => $response->body(),
                    'status_code' => $response->status(),
                    'employee_id' => $user->id
                ]);
            }

            $linkHiveResponse = $response->json();

            // Check if response has the expected structure
            if (!isset($linkHiveResponse['code']) || $linkHiveResponse['code'] !== 200) {
                return apiResponse(400, 'Invalid response from LinkHive', [
                    'link_hive_response' => $linkHiveResponse,
                    'employee_id' => $user->id
                ]);
            }

            $personalLink = $linkHiveResponse['personal'] ?? null;
            $businessLink = $linkHiveResponse['business'] ?? null;

            // Save personal and business links for this specific employee
            if ($personalLink) {
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'personal_profile_link', 
                    $personalLink, 
                    $user->id
                );
            }
            
            if ($businessLink) {
                Integration::setValueForUser(
                    Integration::PROVIDER_LINKHIVE, 
                    'business_profile_link', 
                    $businessLink, 
                    $user->id
                );
            }

            // Update last sync timestamp for this specific employee
            Integration::setValueForUser(
                Integration::PROVIDER_LINKHIVE, 
                'last_sync_at', 
                now()->toISOString(), 
                $user->id
            );

            Log::info('LinkHive profile synced successfully for employee', [
                'employee_id' => $user->id,
                'personal_profile_link' => $personalLink,
                'business_profile_link' => $businessLink
            ]);

            return apiResponse(200, 'LinkHive profile synced successfully', [
                'employee_id' => $user->id,
                'personal_profile_link' => $personalLink,
                'business_profile_link' => $businessLink,
                'synced_at' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to sync LinkHive profile for employee', [
                'employee_id' => $user->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return apiResponse(500, 'Failed to sync LinkHive profile', [
                'error' => $e->getMessage(),
                'employee_id' => $user->id ?? null
            ]);
        }
    }

    /**
     * Get all LinkHive accounts for admin (optional - for management)
     */
    public function getAllAccounts()
    {
        try {
            // Only allow admin users to view all accounts
            $authUser = auth()->user();
            if (!$authUser->hasRole('admin')) {
                return apiResponse(403, 'Access denied. Admin role required.', []);
            }

            $accounts = Integration::where('provider', Integration::PROVIDER_LINKHIVE)
                ->where('key', 'account_status')
                ->with(['employee:id,first_name,last_name,work_email'])
                ->get()
                ->map(function ($integration) {
                    $credentials = Integration::getLinkHiveCredentialsForUser($integration->master_id);
                    return [
                        'employee_id' => $integration->master_id,
                        'employee' => $integration->employee,
                        'status' => $integration->value,
                        'credentials' => $credentials,
                        'sso_url' => isset($credentials['external_id']) 
                            ? $this->getLinkHiveDashboardUrl().'?id='.$credentials['external_id'] 
                            : null
                    ];
                });

            return apiResponse(200, 'All LinkHive accounts retrieved', [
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