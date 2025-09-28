<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Company;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
class EmailIntegrationController extends Controller
{

    /**
     * Generate Gmail OAuth URL with employee context
     */
    public function getGmailAuthUrl(Request $request)
    {
        try {
            $employeeId = $request->get('employee_id') ?? auth()->id();
            $tenantIdentifier = $request->attributes->get('requestIdentifier');
            
            if (!$employeeId) {
                return apiResponse(400, 'Employee ID is required');
            }

            if (!$tenantIdentifier) {
                return apiResponse(400, 'Tenant identifier is required');
            }

            // Verify employee exists
            $employee = \App\Models\Tenant\Employee::find($employeeId);
            if (!$employee) {
                return apiResponse(404, 'Employee not found');
            }

            $state = [
                'tenant' => $tenantIdentifier,
                'employee_id' => $employeeId,
                'timestamp' => time()
            ];

            $params = [
                'client_id' => config('services.google_email.client_id'),
                'redirect_uri' => config('services.google_email.redirect_uri'),
                'scope' => 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/pubsub',
                'response_type' => 'code',
                'access_type' => 'offline',
                'prompt' => 'consent',
                'state' => base64_encode(json_encode($state))
            ];

            $authUrl = 'https://accounts.google.com/o/oauth2/auth?' . http_build_query($params);
            
            Log::info('Gmail OAuth URL generated for employee', [
                'employee_id' => $employeeId,
                'tenant' => $tenantIdentifier,
                'auth_url' => $authUrl
            ]);
            
            return apiResponse(200, 'Gmail OAuth URL generated', [
                'url' => $authUrl,
                'employee_id' => $employeeId,
                'employee_name' => $employee->first_name . ' ' . $employee->last_name
            ]);
            
        } catch (\Exception $e) {
            Log::error('Failed to generate Gmail OAuth URL', [
                'error' => $e->getMessage(),
                'employee_id' => $request->get('employee_id'),
                'tenant' => $request->attributes->get('requestIdentifier')
            ]);
            
            return apiResponse(500, 'Failed to generate OAuth URL', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Login with Gmail - Save access token with refresh capability and setup webhook
     */
    public function loginWithGmail(Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
            'refresh_token' => 'nullable|string',
            'expires_in' => 'required|integer',
            'code' => 'nullable|string',
        ]);

        try {
            $accessToken = $request->access_token;
            $refreshToken = $request->refresh_token;
            $expiresIn = $request->expires_in;

            // If we have an authorization code, exchange it for tokens with offline access
            if ($request->code && !$refreshToken) {
                $tokenData = $this->exchangeCodeForTokens($request->code);
                if ($tokenData) {
                    $accessToken = $tokenData['access_token'];
                    $refreshToken = $tokenData['refresh_token'] ?? null;
                    $expiresIn = $tokenData['expires_in'];
                }
            }

            // Get user profile
            $userProfile = $this->getEnhancedGmailUserProfile($accessToken);
            if (!$userProfile) {
                return apiResponse(400, 'Failed to retrieve user profile from Gmail');
            }

            // Setup Gmail webhook for this tenant's account
            $webhookSetup = $this->setupGmailWebhook($request,$accessToken, $userProfile['email']);

            if (!$webhookSetup['success']) {
                return apiResponse(500, 'Failed to setup Gmail webhook', [
                    'error' => $webhookSetup['error'] ?? 'Unknown error'
                ]);
                Log::warning('Gmail webhook setup encountered issues', [
                    'email' => $userProfile['email'],
                    'error' => $webhookSetup['error'] ?? 'Unknown error'
                ]);
            }

            // Store Gmail credentials with extended information
            Integration::setValue(Integration::PROVIDER_GMAIL, 'access_token', $accessToken);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'refresh_token', $refreshToken);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_in', $expiresIn);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_at', now()->addSeconds($expiresIn)->toISOString());
            Integration::setValue(Integration::PROVIDER_GMAIL, 'connected_at', now()->toISOString());
            Integration::setValue(Integration::PROVIDER_GMAIL, 'status', 'connected');

            // Save user profile information
            Integration::setValue(Integration::PROVIDER_GMAIL, 'email', $userProfile['email']);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'name', $userProfile['name']);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'picture', $userProfile['picture'] ?? null);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'user_id', $userProfile['id'] ?? null);

            
            // Store webhook information
            if (isset($webhookSetup['success'])) {
                Integration::setValue(Integration::PROVIDER_GMAIL, 'webhook_status', $webhookSetup['success'] ? 'active' : 'failed');
            }

            if (isset($webhookSetup['topic']) && $webhookSetup['topic'] !== null) {
                Integration::setValue(Integration::PROVIDER_GMAIL, 'webhook_topic', $webhookSetup['topic']);
            }

            if (isset($webhookSetup['subscription']) && $webhookSetup['subscription'] !== null) {
                Integration::setValue(Integration::PROVIDER_GMAIL, 'webhook_subscription', json_encode($webhookSetup['subscription']));
            }

            if (isset($webhookSetup['history_id']) && $webhookSetup['history_id'] !== null) {
                Integration::setValue(Integration::PROVIDER_GMAIL, 'history_id', $webhookSetup['history_id']);
            }

            // Optimize token if refresh token is available
            if ($refreshToken) {
                $this->optimizeTokenExpiry($refreshToken);
            }

            Log::info('Gmail integration successful', [
                'email' => $userProfile['email'],
                'name' => $userProfile['name'],
                'has_refresh_token' => !empty($refreshToken),
                'webhook_status' => $webhookSetup['success'] ? 'active' : 'failed',
                'expires_in' => $expiresIn
            ]);

            return apiResponse(200, 'Gmail connected successfully', [
                'status' => 'connected',
                'email' => $userProfile['email'],
                'name' => $userProfile['name'],
                'connected_at' => now()->toISOString(),
                'expires_at' => now()->addSeconds($expiresIn)->toISOString(),
                'has_refresh_token' => !empty($refreshToken),
                'webhook_setup' => $webhookSetup
            ]);
        } catch (\Exception $e) {
            Log::error('Gmail integration failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return apiResponse(500, 'Failed to connect Gmail', [
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * Gmail OAuth callback - Store tokens in Integration table per employee
     */
    public function gmailCallback(Request $request)
    {
        try {
            $uri = $_SERVER['REQUEST_URI'] ?? '';

            // Parse query string manually
            $parts = parse_url($uri);
            $params = [];
            if (!empty($parts['query'])) {
                parse_str($parts['query'], $params);
            }

            $state = $params['state'] ?? $request->get('state');
            $code = $params['code'] ?? $request->get('code');
            $error = $params['error'] ?? $request->get('error');

            // Handle OAuth errors
            if ($error) {
                Log::error('Gmail OAuth error', [
                    'error' => $error,
                    'error_description' => $params['error_description'] ?? 'Unknown error'
                ]);
                
                $frontendUrl = config('app.frontend_url');
                return redirect($frontendUrl . '/software-integration?error=' . urlencode($error));
            }

            if (!$state || !$code) {
                Log::error('Gmail OAuth callback missing required parameters', [
                    'has_state' => !empty($state),
                    'has_code' => !empty($code),
                    'uri' => $uri
                ]);
                
                return response()->json(['message' => 'Missing required OAuth parameters'], 400);
            }

            // Decode state to get tenant and employee info
            $stateData = json_decode(base64_decode($state), true);
            
            if (!$stateData || !isset($stateData['tenant']) || !isset($stateData['employee_id'])) {
                Log::error('Invalid state data in Gmail OAuth callback', [
                    'state_data' => $stateData
                ]);
                
                return response()->json(['message' => 'Invalid state data'], 400);
            }

            $tenantIdentifier = $stateData['tenant'];
            $employeeId = $stateData['employee_id'];

            // Set tenant context
            $company = Company::on('mysql')->where('identifier', $tenantIdentifier)->first();

            if (!$company) {
                Log::error('Tenant not found in Gmail OAuth callback', [
                    'tenant' => $tenantIdentifier
                ]);
                
                return response()->json(['message' => 'Tenant not found: ' . $tenantIdentifier], 404);
            }

            // Configure tenant connection
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            // Verify we can connect to tenant database
            try {
                DB::connection('tenant')->getPdo();
            } catch (\Exception $e) {
                Log::error('Failed to connect to tenant database in Gmail callback', [
                    'tenant' => $tenantIdentifier,
                    'error' => $e->getMessage()
                ]);
                
                return response()->json(['message' => 'Failed to connect to tenant database'], 500);
            }

            // Verify employee exists
            $employee = \App\Models\Tenant\Employee::on('tenant')->find($employeeId);
            if (!$employee) {
                Log::error('Employee not found in Gmail OAuth callback', [
                    'employee_id' => $employeeId,
                    'tenant' => $tenantIdentifier
                ]);
                
                return response()->json(['message' => 'Employee not found'], 404);
            }

            // Exchange authorization code for tokens
            $tokenData = $this->exchangeCodeForTokens($code);
           
            if (!$tokenData) {
                Log::error('Failed to exchange code for tokens in Gmail callback');
                
                $frontendUrl = config('app.frontend_url');
                return redirect($frontendUrl . "/$tenantIdentifier/integrations?error=" . urlencode('token_exchange_failed'));
            }

            $accessToken = $tokenData['access_token'];
            $refreshToken = $tokenData['refresh_token'] ?? null;
            $expiresIn = $tokenData['expires_in'];

            // $accessToken = "ya29.a0AQQ_BDTYqUSiIBv51B32K-AGObqJqMvQlZJk5iw2RlNc_XIc7KVf-_2svtsumGd1qEJmdL5gUWkvINkkS03tVuTBgEjdXViR2p1KRdk6vKJvBp0ziLL1dhH0q2EJmKe-ZPVUfVwvKyijqoVCdMyQNSo2YPz_W2bEbS0AuPq9YGCUV9P_Fn682Mf5SdXrDvXEt_e_37MaCgYKAWkSARQSFQHGX2MiOiMQrWM9726ohBpZMF4b-A0206";
            // $refreshToken = "1//0gl63xUtZmdfECgYIARAAGBASNwF-L9Ir_XKFIkbybbaE75-1onTGeyBCB-qjxaPdFObGcZfPKHkjaF9c4lO1mLg9bQXhC2W-IIE";
            // $expiresIn = "3599";

            if (!$refreshToken) {
                Log::warning('No refresh token received in Gmail OAuth callback', [
                    'employee_id' => $employeeId,
                    'tenant' => $tenantIdentifier
                ]);
            }

            // Get user profile
            $userProfile = $this->getEnhancedGmailUserProfile($accessToken);
            
            if (!$userProfile) {
                Log::error('Failed to get Gmail user profile in callback');
                
                $frontendUrl = config('app.frontend_url');
                return redirect($frontendUrl . "/$tenantIdentifier/integrations?error=" . urlencode('profile_fetch_failed'));
            }

            // Validate Gmail email matches employee work email
            $gmailEmail = strtolower(trim($userProfile['email']));
            $workEmail = strtolower(trim($employee->work_email));

            if ($gmailEmail !== $workEmail) {
                Log::warning('Gmail email does not match employee work email', [
                    'employee_id' => $employeeId,
                    'employee_name' => $employee->first_name . ' ' . $employee->last_name,
                    'gmail_email' => $gmailEmail,
                    'work_email' => $workEmail,
                    'tenant' => $tenantIdentifier
                ]);
                
                $frontendUrl = config('app.frontend_url');
                return redirect($frontendUrl . "/$tenantIdentifier/software-integration?error=" . urlencode('email_mismatch') . '&gmail_email=' . urlencode($gmailEmail) . '&work_email=' . urlencode($workEmail));
            }

            Log::info('Gmail email validation passed', [
                'employee_id' => $employeeId,
                'email' => $gmailEmail,
                'tenant' => $tenantIdentifier
            ]);

            // Setup Gmail webhook for this employee's account
            $webhookSetup = $this->setupGmailWebhookForEmployee($accessToken, $userProfile['email'], $tenantIdentifier, $employeeId);

            $employeeData = [
                'access_token' => $accessToken,
                'refresh_token' => $refreshToken,
                'expires_in' => (int)$expiresIn, // Convert to int
                'expires_at' => now()->addSeconds((int)$expiresIn)->toDateTimeString(), // Convert to int
                'connected_at' => now()->toDateTimeString(),
                'status' => 'connected',
                'email' => $userProfile['email'],
                'name' => $userProfile['name'],
                'picture' => $userProfile['picture'] ?? null,
                'user_id' => $userProfile['id'] ?? null,
                'webhook_status' => $webhookSetup['success'] ? 'active' : 'failed',
                'webhook_topic' => $webhookSetup['topic'] ?? null,
                'webhook_subscription' => isset($webhookSetup['subscription']) ? json_encode($webhookSetup['subscription']) : null,
                'history_id' => $webhookSetup['history_id'] ?? null
            ];
           
            // Store Gmail integration data for this employee
            $this->storeGmailIntegrationForEmployee($employeeId, $employeeData);

            Log::info('Gmail integration successful for employee', [
                'employee_id' => $employeeId,
                'email' => $userProfile['email'],
                'tenant' => $tenantIdentifier,
                'has_refresh_token' => !empty($refreshToken),
                'webhook_status' => $webhookSetup['success'] ? 'active' : 'failed'
            ]);

            // Redirect to frontend with success
            $frontendUrl = config('app.frontend_url');
            return redirect($frontendUrl . "/$tenantIdentifier/software-integration?gmail=connected&email=" . urlencode($userProfile['email']));

        } catch (\Exception $e) {
            Log::error('Gmail OAuth callback failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request' => $request->all(),
                'uri' => $_SERVER['REQUEST_URI'] ?? 'unknown'
            ]);

            $frontendUrl = config('app.frontend_url');
            $tenantIdentifier = $stateData['tenant'] ?? 'unknown';
            
            return redirect($frontendUrl . "/$tenantIdentifier/software-integration?error=" . urlencode('callback_failed'));
        }
    }
    /**
     * Store Gmail integration data for specific employee
     */
    private function storeGmailIntegrationForEmployee($employeeId, $data)
    {
        
        try {
            foreach ($data as $key => $value) {
                if ($value !== null) {
                    Integration::updateOrCreate(
                        [
                            'provider' => Integration::PROVIDER_GMAIL,
                            'key' => $key,
                            'master_id' => $employeeId 
                        ],
                        [
                            'value' => is_array($value) ? json_encode($value) : $value,
                            'updated_at' => now()
                        ]
                    );
                }
            }

            Log::info('Gmail integration data stored for employee', [
                'employee_id' => $employeeId,
                'keys_stored' => array_keys($data)
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to store Gmail integration for employee', [
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Get Gmail integration value for specific employee
     */
    public static function getGmailValueForEmployee($key, $employeeId)
    {
        $integration = Integration::where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', $key)
            ->where('master_id', $employeeId)
            ->first();

        return $integration ? $integration->value : null;
    }

    /**
     * Setup Gmail webhook for specific employee
     */
    private function setupGmailWebhookForEmployee($accessToken, $emailAddress, $tenantIdentifier, $employeeId)
    {
        try {
            $projectId = config('services.google_email.project_id');
            $topicId = "gmail-webhooks";
            
            if (!$projectId) {
                return [
                    'success' => false,
                    'error' => 'Google project ID not configured'
                ];
            }
            
            $topicName = "projects/{$projectId}/topics/{$topicId}";
            $subscriptionName = "projects/{$projectId}/subscriptions/gmail-webhook-{$tenantIdentifier}-{$employeeId}";
            $webhookUrl = config('app.url') . "/api/webhooks/gmail/{$tenantIdentifier}/{$employeeId}";
            //$webhookUrl = "https://api.archesconstructioncrm.com/api/webhooks/gmail/{$tenantIdentifier}/{$employeeId}";
            
            Log::info('Setting up Gmail webhook for employee', [
                'employee_id' => $employeeId,
                'webhook_url' => $webhookUrl,
                'email' => $emailAddress,
                'subscription_name' => $subscriptionName
            ]);

            // Create or update subscription for this employee
            $subscriptionResult = $this->createOrUpdatePubSubSubscription(
                $projectId, 
                $topicId, 
                "gmail-webhook-{$tenantIdentifier}-{$employeeId}", 
                $webhookUrl
            );

            if (!$subscriptionResult['success']) {
                return [
                    'success' => false,
                    'error' => $subscriptionResult['error']
                ];
            }

            // Get history ID
            $historyResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            $historyId = null;
            if ($historyResponse->successful()) {
                $historyId = $historyResponse->json()['historyId'] ?? null;
            }

            // Setup Gmail watch
            $watchResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
                'Content-Type' => 'application/json'
            ])->post('https://gmail.googleapis.com/gmail/v1/users/me/watch', [
                'topicName' => $topicName,
                'labelIds' => ['INBOX'],
                'labelFilterAction' => 'include'
            ]);

            if ($watchResponse->successful()) {
                return [
                    'success' => true,
                    'topic' => $topicName,
                    'subscription' => $subscriptionName,
                    'subscription_result' => $subscriptionResult,
                    'watch_data' => $watchResponse->json(),
                    'history_id' => $historyId,
                    'webhook_url' => $webhookUrl
                ];
            } else {
                return [
                    'success' => false,
                    'error' => $watchResponse->json()
                ];
            }

        } catch (\Exception $e) {
            Log::error('Error setting up Gmail webhook for employee', [
                'employee_id' => $employeeId,
                'email' => $emailAddress,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get Gmail status for specific employee
     */
    public function getGmailStatusForEmployee(Request $request)
    {
        try {
            $employeeId = $request->get('employee_id') ?? auth()->id();
            
            if (!$employeeId) {
                return apiResponse(400, 'Employee ID is required');
            }

            $employee = \App\Models\Tenant\Employee::find($employeeId);
            if (!$employee) {
                return apiResponse(404, 'Employee not found');
            }

            $status = self::getGmailValueForEmployee('status', $employeeId);
            $email = self::getGmailValueForEmployee('email', $employeeId);
            $connectedAt = self::getGmailValueForEmployee('connected_at', $employeeId);
            $expiresAt = self::getGmailValueForEmployee('expires_at', $employeeId);
            $webhookStatus = self::getGmailValueForEmployee('webhook_status', $employeeId);

            return apiResponse(200, 'Gmail status retrieved for employee', [
                'employee_id' => $employeeId,
                'employee_name' => $employee->first_name . ' ' . $employee->last_name,
                'gmail' => [
                    'connected' => $status === 'connected',
                    'email' => $email,
                    'connected_at' => $connectedAt,
                    'expires_at' => $expiresAt,
                    'webhook_status' => $webhookStatus
                ]
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to get Gmail status for employee', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Setup Gmail webhook using Google Pub/Sub
     */
    private function setupGmailWebhook($request, string $accessToken, string $emailAddress): array
    {
        try {
            $tenantId = $request->attributes->get('requestIdentifier');
            $projectId = config('services.google_email.project_id');
            $topicId = "gmail-webhooks";
            
            if (!$projectId) {
                Log::error('Google project ID not configured');
                return [
                    'success' => false,
                    'message' => 'Google project ID not configured',
                    'error' => 'Missing project ID configuration'
                ];
            }
            
            $topicName = "projects/{$projectId}/topics/{$topicId}";
            $subscriptionName = "projects/{$projectId}/subscriptions/gmail-webhook-{$tenantId}";
            $webhookUrl = config('app.url') . '/api/webhooks/gmail/' . $tenantId;
            //$webhookUrl = "https://api.archesconstructioncrm.com/api/webhooks/gmail/{$tenantId}";
            
            Log::info('Setting up Gmail webhook', [
                'webhook_url' => $webhookUrl,
                'tenant_id' => $tenantId,
                'topic_name' => $topicName,
                'subscription_name' => $subscriptionName
            ]);

            // Step 1: Create or update Pub/Sub push subscription with webhook URL
            $subscriptionResult = $this->createOrUpdatePubSubSubscription(
                $projectId, 
                $topicId, 
                "gmail-webhook-{$tenantId}", 
                $webhookUrl
            );

            if (!$subscriptionResult['success']) {
                return [
                    'success' => false,
                    'message' => 'Failed to setup Pub/Sub subscription',
                    'error' => $subscriptionResult['error']
                ];
            }

            // Step 2: Get current history ID
            $historyResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            $historyId = null;
            if ($historyResponse->successful()) {
                $historyId = $historyResponse->json()['historyId'] ?? null;
            }

            // Step 3: Setup Gmail push notification (this tells Gmail to publish to the topic)
            $watchResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
                'Content-Type' => 'application/json'
            ])->post('https://gmail.googleapis.com/gmail/v1/users/me/watch', [
                'topicName' => $topicName,  // Gmail publishes to this topic
                'labelIds' => ['INBOX'],
                'labelFilterAction' => 'include'
            ]);

            if ($watchResponse->successful()) {
                $watchData = $watchResponse->json();
                
                Log::info('Gmail webhook setup successful', [
                    'email' => $emailAddress,
                    'tenant_id' => $tenantId,
                    'topic' => $topicName,
                    'subscription' => $subscriptionName,
                    'webhook_url' => $webhookUrl,
                    'expiration' => $watchData['expiration'] ?? null
                ]);

                return [
                    'success' => true,
                    'message' => 'Gmail webhook setup successful',
                    'topic' => $topicName,
                    'subscription' => $subscriptionName,
                    'subscription_result' => $subscriptionResult,
                    'watch_data' => $watchData,
                    'history_id' => $historyId,
                    'webhook_url' => $webhookUrl
                ];
            } else {
                Log::warning('Gmail webhook setup failed', [
                    'email' => $emailAddress,
                    'error' => $watchResponse->json(),
                    'webhook_url' => $webhookUrl
                ]);

                return [
                    'success' => false,
                    'message' => 'Gmail webhook setup failed',
                    'error' => $watchResponse->json()
                ];
            }

        } catch (\Exception $e) {
            Log::error('Error setting up Gmail webhook', [
                'email' => $emailAddress,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error setting up Gmail webhook',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Create or update Pub/Sub subscription with webhook URL
     */
    private function createOrUpdatePubSubSubscription($projectId, $topicId, $subscriptionId, $webhookUrl)
    {
        try {
            // First, check if subscription exists
            $subscriptionName = "projects/{$projectId}/subscriptions/{$subscriptionId}";
            $topicName = "projects/{$projectId}/topics/{$topicId}";
            
            // Get Google Cloud access token
            $googleCloudToken = $this->getGoogleCloudAccessToken();
            
            if (!$googleCloudToken) {
                return [
                    'success' => false,
                    'error' => 'Failed to get Google Cloud access token'
                ];
            }

            // Try to get existing subscription
            $existingSubscription = Http::withHeaders([
                'Authorization' => 'Bearer ' . $googleCloudToken,
            ])->get("https://pubsub.googleapis.com/v1/{$subscriptionName}");

            if ($existingSubscription->successful()) {
                // Update existing subscription using modifyPushConfig endpoint
                Log::info('Updating existing Pub/Sub subscription using modifyPushConfig', [
                    'subscription' => $subscriptionName,
                    'webhook_url' => $webhookUrl
                ]);

                $updateResponse = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $googleCloudToken,
                    'Content-Type' => 'application/json'
                ])->post("https://pubsub.googleapis.com/v1/{$subscriptionName}:modifyPushConfig", [
                    'pushConfig' => [
                        'pushEndpoint' => $webhookUrl
                    ]
                ]);

                if ($updateResponse->successful()) {
                    Log::info('Successfully updated Pub/Sub subscription push config');
                    return [
                        'success' => true,
                        'action' => 'updated',
                        'subscription' => $subscriptionName
                    ];
                } else {
                    Log::error('Failed to update subscription push config', [
                        'status' => $updateResponse->status(),
                        'response' => $updateResponse->json()
                    ]);
                    
                    return [
                        'success' => false,
                        'error' => 'Failed to update subscription: ' . json_encode($updateResponse->json())
                    ];
                }
            } else {
                // Create new subscription
                Log::info('Creating new Pub/Sub subscription', [
                    'subscription' => $subscriptionName,
                    'topic' => $topicName,
                    'webhook_url' => $webhookUrl
                ]);

                $createResponse = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $googleCloudToken,
                    'Content-Type' => 'application/json'
                ])->put("https://pubsub.googleapis.com/v1/{$subscriptionName}", [
                    'topic' => $topicName,
                    'pushConfig' => [
                        'pushEndpoint' => $webhookUrl
                    ]
                ]);

                if ($createResponse->successful()) {
                    Log::info('Successfully created new Pub/Sub subscription');
                    return [
                        'success' => true,
                        'action' => 'created',
                        'subscription' => $subscriptionName
                    ];
                } else {
                    Log::error('Failed to create subscription', [
                        'status' => $createResponse->status(),
                        'response' => $createResponse->json()
                    ]);
                    
                    return [
                        'success' => false,
                        'error' => 'Failed to create subscription: ' . json_encode($createResponse->json())
                    ];
                }
            }

        } catch (\Exception $e) {
            Log::error('Exception in createOrUpdatePubSubSubscription', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return [
                'success' => false,
                'error' => 'Exception: ' . $e->getMessage()
            ];
        }
    }

    /**
     * Get Google Cloud access token for Pub/Sub API
     */
    private function getGoogleCloudAccessToken()
    {
        try {
            // Check if Gmail token needs refresh first
            $this->autoRefreshGmailTokenIfNeeded();

            // Option 1: Use Service Account (RECOMMENDED for Pub/Sub)
            $serviceAccountPath = storage_path('app/google-service-account.json');
            
            if (file_exists($serviceAccountPath)) {
                $client = new \Google\Client();
                $client->setAuthConfig($serviceAccountPath);
                $client->addScope('https://www.googleapis.com/auth/pubsub');
                
                $accessToken = $client->fetchAccessTokenWithAssertion();
                
                if (isset($accessToken['access_token'])) {
                    return $accessToken['access_token'];
                }
            }
            
            // Option 2: Try to use Gmail token with additional scopes
            $gmailToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');
            
            // Test if Gmail token has pub/sub permissions
            if ($gmailToken) {
                $testResponse = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $gmailToken,
                ])->get('https://pubsub.googleapis.com/v1/projects/' . config('services.google_email.project_id') . '/topics');
                
                if ($testResponse->successful()) {
                    return $gmailToken;
                }
            }
            
            Log::error('No valid Google Cloud access token available');
            return null;
            
        } catch (\Exception $e) {
            Log::error('Failed to get Google Cloud access token', [
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }
    /**
     * Auto-refresh Gmail token if it's about to expire
     */
    private function autoRefreshGmailTokenIfNeeded()
    {
        try {
            $expiresAt = Integration::getValue(Integration::PROVIDER_GMAIL, 'expires_at');
            $refreshToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'refresh_token');

            if (!$expiresAt || !$refreshToken) {
                return false;
            }

            $expiresAtCarbon = \Carbon\Carbon::parse($expiresAt);
            
            // Refresh if token expires in next 10 minutes
            if ($expiresAtCarbon->isBefore(now()->addMinutes(10))) {
                Log::info('Auto-refreshing Gmail token as it expires soon', [
                    'current_expiry' => $expiresAt,
                    'minutes_until_expiry' => $expiresAtCarbon->diffInMinutes(now())
                ]);

                return $this->performGmailTokenRefresh($refreshToken);
            }

            return false;
        } catch (\Exception $e) {
            Log::error('Error in auto-refresh check', [
                'error' => $e->getMessage()
            ]);
            return false;
        }
    }

    /**
     * Exchange authorization code for tokens with offline access and extended expiry
     */
    private function exchangeCodeForTokens($authCode)
    {
        try {
            $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'client_id' => config('services.google_email.client_id'),
                'client_secret' => config('services.google_email.client_secret'),
                'code' => $authCode,
                'grant_type' => 'authorization_code',
                'redirect_uri' => config('services.google_email.redirect_uri'),
               // 'access_type' => 'offline', // Request offline access
                //'prompt' => 'consent' // Force consent to get refresh token
            ]);

            if ($response->successful()) {
                $data = $response->json();

                Log::info('Token exchange successful', [
                    'has_refresh_token' => isset($data['refresh_token']),
                    'access_token_expires_in' => $data['expires_in'],
                    'token_type' => $data['token_type'] ?? 'bearer'
                ]);

                return $data;
            }

            Log::error('Failed to exchange code for tokens', [
                'status' => $response->status(),
                'response' => $response->json()
            ]);

            return null;
        } catch (\Exception $e) {
            Log::error('Exception during token exchange', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Get enhanced Gmail user profile with more information
     */
    private function getEnhancedGmailUserProfile($accessToken)
    {
        try {
            // First get basic profile from Google OAuth2
            $profileResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://www.googleapis.com/oauth2/v2/userinfo');

            if (!$profileResponse->successful()) {
                // Fallback to Gmail profile
                return $this->getGmailUserProfile($accessToken);
            }

            $profileData = $profileResponse->json();

            // Also get Gmail-specific profile for additional info
            $gmailResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            $gmailData = $gmailResponse->successful() ? $gmailResponse->json() : [];

            return [
                'id' => $profileData['id'] ?? null,
                'email' => $profileData['email'] ?? $gmailData['emailAddress'] ?? null,
                'name' => $profileData['name'] ?? $profileData['email'] ?? $gmailData['emailAddress'] ?? 'Unknown User',
                'given_name' => $profileData['given_name'] ?? null,
                'family_name' => $profileData['family_name'] ?? null,
                'picture' => $profileData['picture'] ?? null,
                'verified_email' => $profileData['verified_email'] ?? false,
                'messages_total' => $gmailData['messagesTotal'] ?? 0,
                'threads_total' => $gmailData['threadsTotal'] ?? 0
            ];
        } catch (\Exception $e) {
            Log::error('Failed to get enhanced Gmail user profile', ['error' => $e->getMessage()]);

            // Fallback to basic profile
            return $this->getGmailUserProfile($accessToken);
        }
    }

    /**
     * Optimize token expiry by refreshing immediately to get maximum duration
     */
    private function optimizeTokenExpiry($refreshToken)
    {
        try {
            Log::info('Attempting to optimize token expiry');

            // Immediately refresh the token to get maximum duration
            $refreshResult = $this->performGmailTokenRefresh($refreshToken);

            if ($refreshResult) {
                Log::info('Token expiry optimized successfully', [
                    'new_expires_in' => $refreshResult['expires_in']
                ]);
            }
        } catch (\Exception $e) {
            Log::warning('Failed to optimize token expiry', ['error' => $e->getMessage()]);
        }
    }

    /**
     * Perform Gmail token refresh with better error handling
     */
    private function performGmailTokenRefresh($refreshToken)
    {
        try {
            Log::info('Attempting to refresh Gmail token');

            $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'client_id' => config('services.google_email.client_id'),
                'client_secret' => config('services.google_email.client_secret'),
                'refresh_token' => $refreshToken,
                'grant_type' => 'refresh_token'
            ]);

            if ($response->successful()) {
                $data = $response->json();

                // Update stored tokens
                Integration::setValue(Integration::PROVIDER_GMAIL, 'access_token', $data['access_token']);
                Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_in', $data['expires_in']);
                Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_at', now()->addSeconds($data['expires_in'])->toDateTimeString());
                Integration::setValue(Integration::PROVIDER_GMAIL, 'last_refreshed_at', now()->toDateTimeString());

                // Update refresh token if new one is provided (Google sometimes rotates them)
                if (isset($data['refresh_token'])) {
                    Integration::setValue(Integration::PROVIDER_GMAIL, 'refresh_token', $data['refresh_token']);
                    Log::info('New refresh token received and stored');
                }

                Log::info('Gmail token refreshed successfully', [
                    'expires_in' => $data['expires_in'],
                    'expires_at' => now()->addSeconds($data['expires_in'])->toDateTimeString(),
                    'has_new_refresh_token' => isset($data['refresh_token'])
                ]);

                return $data;
            }

            Log::error('Failed to refresh Gmail token', [
                'status' => $response->status(),
                'response' => $response->json()
            ]);

            return false;
        } catch (\Exception $e) {
            Log::error('Exception during Gmail token refresh', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return false;
        }
    }

    /**
     * Enhanced refresh Gmail token method
     */
    private function refreshGmailToken()
    {
        try {
            $refreshToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'refresh_token');

            if (!$refreshToken) {
                Log::warning('No refresh token available for Gmail');
                return false;
            }

            return $this->performGmailTokenRefresh($refreshToken);
        } catch (\Exception $e) {
            Log::error('Failed to refresh Gmail token', ['error' => $e->getMessage()]);
            return false;
        }
    }

    /**
     * Get Gmail token info for debugging
     */
    public function getGmailTokenInfo()
    {
        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');

            if (!$accessToken) {
                return apiResponse(404, 'No Gmail token found');
            }

            $response = Http::get('https://oauth2.googleapis.com/tokeninfo', [
                'access_token' => $accessToken
            ]);

            if ($response->successful()) {
                $tokenInfo = $response->json();

                return apiResponse(200, 'Gmail token info retrieved', [
                    'expires_in' => $tokenInfo['expires_in'] ?? 0,
                    'scope' => $tokenInfo['scope'] ?? '',
                    'audience' => $tokenInfo['aud'] ?? '',
                    'issued_to' => $tokenInfo['issued_to'] ?? '',
                    'expires_at' => Integration::getValue(Integration::PROVIDER_GMAIL, 'expires_at'),
                    'has_refresh_token' => !empty(Integration::getValue(Integration::PROVIDER_GMAIL, 'refresh_token'))
                ]);
            }

            return apiResponse(400, 'Invalid or expired token');
        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to get token info', ['error' => $e->getMessage()]);
        }
    }

    /**
     * Login with Outlook - Save access token
     */
    public function loginWithOutlook(Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
            // 'refresh_token' => 'required|string',
            'expires_in' => 'required|integer',
        ]);

        try {
            // Store Outlook credentials
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'access_token', $request->access_token);
            //  Integration::setValue(Integration::PROVIDER_OUTLOOK, 'refresh_token', $request->refresh_token);
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'expires_in', $request->expires_in);
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'expires_at', now()->addSeconds($request->expires_in)->toISOString());
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'connected_at', now()->toISOString());
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'status', 'connected');

            // Get user profile
            $userProfile = $this->getOutlookUserProfile($request->access_token);

            if ($userProfile) {
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'email', $userProfile['email']);
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'name', $userProfile['name']);
            }

            Log::info('Outlook integration successful', [
                'email' => $userProfile['email'] ?? null
            ]);

            return apiResponse(200, 'Outlook connected successfully', [
                'status' => 'connected',
                'email' => $userProfile['email'] ?? null,
                'connected_at' => now()->toISOString()
            ]);
        } catch (\Exception $e) {
            Log::error('Outlook integration failed', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to connect Outlook', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * List Gmail emails based on sent email subjects
     */
    public function listGmailEmails(Request $request)
    {
        $request->validate([
            'contact_id' => 'required|integer|exists:tenant.contacts,id',
            'limit' => 'nullable|integer|min:1|max:50'
        ]);

        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');

            if (!$accessToken) {
                return apiResponse(401, 'Gmail not connected', [
                    'error' => 'Please connect your Gmail account first'
                ]);
            }

            // Check if token is expired
            if ($this->isGmailTokenExpired()) {
                $refreshResult = $this->refreshGmailToken();
                if (!$refreshResult) {
                    return apiResponse(401, 'Gmail token expired', [
                        'error' => 'Please reconnect your Gmail account'
                    ]);
                }
                $accessToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');
            }

            // Get sent email subjects for this contact
            $sentSubjects = EmailLog::where('contact_id', $request->contact_id)
                ->whereNotNull('subject')
                ->pluck('subject')
                ->unique()
                ->toArray();

            if (empty($sentSubjects)) {
                return apiResponse(200, 'No sent emails found for this contact', [
                    'emails' => []
                ]);
            }

            $allEmails = [];
            $limit = $request->get('limit', 20);

            foreach ($sentSubjects as $subject) {
                $emails = $this->fetchGmailEmailsBySubject($accessToken, $subject, $limit);
                $allEmails = array_merge($allEmails, $emails);
            }

            // Sort by date descending
            usort($allEmails, function ($a, $b) {
                return strtotime($b['date']) - strtotime($a['date']);
            });

            // Limit results
            $allEmails = array_slice($allEmails, 0, $limit);

            return apiResponse(200, 'Gmail emails retrieved successfully', [
                'emails' => $allEmails,
                'total_subjects_checked' => count($sentSubjects)
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to fetch Gmail emails', [
                'error' => $e->getMessage(),
                'contact_id' => $request->contact_id
            ]);

            return apiResponse(500, 'Failed to fetch Gmail emails', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * List Outlook emails based on sent email subjects
     */
    public function listOutlookEmails(Request $request)
    {
        $request->validate([
            'contact_id' => 'required|integer|exists:tenant.contacts,id',
            'limit' => 'nullable|integer|min:1|max:50'
        ]);

        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'access_token');

            if (!$accessToken) {
                return apiResponse(401, 'Outlook not connected', [
                    'error' => 'Please connect your Outlook account first'
                ]);
            }

            // Check if token is expired
            if ($this->isOutlookTokenExpired()) {
                $refreshResult = $this->refreshOutlookToken();
                if (!$refreshResult) {
                    return apiResponse(401, 'Outlook token expired', [
                        'error' => 'Please reconnect your Outlook account'
                    ]);
                }
                $accessToken = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'access_token');
            }

            // Get sent email subjects for this contact
            $sentSubjects = EmailLog::where('contact_id', $request->contact_id)
                ->whereNotNull('subject')
                ->pluck('subject')
                ->unique()
                ->toArray();

            if (empty($sentSubjects)) {
                return apiResponse(200, 'No sent emails found for this contact', [
                    'emails' => []
                ]);
            }

            $allEmails = [];
            $limit = $request->get('limit', 20);

            foreach ($sentSubjects as $subject) {
                $emails = $this->fetchOutlookEmailsBySubject($accessToken, $subject, $limit);
                $allEmails = array_merge($allEmails, $emails);
            }

            // Sort by date descending
            usort($allEmails, function ($a, $b) {
                return strtotime($b['date']) - strtotime($a['date']);
            });

            // Limit results
            $allEmails = array_slice($allEmails, 0, $limit);

            return apiResponse(200, 'Outlook emails retrieved successfully', [
                'emails' => $allEmails,
                'total_subjects_checked' => count($sentSubjects)
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to fetch Outlook emails', [
                'error' => $e->getMessage(),
                'contact_id' => $request->contact_id
            ]);

            return apiResponse(500, 'Failed to fetch Outlook emails', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get Gmail user profile
     */
    private function getGmailUserProfile($accessToken)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'email' => $data['emailAddress'],
                    'name' => $data['emailAddress'] // Gmail API doesn't provide name in profile
                ];
            }

            return null;
        } catch (\Exception $e) {
            Log::error('Failed to get Gmail user profile', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Get Outlook user profile
     */
    private function getOutlookUserProfile($accessToken)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://graph.microsoft.com/v1.0/me');

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'email' => $data['mail'] ?? $data['userPrincipalName'],
                    'name' => $data['displayName']
                ];
            }

            return null;
        } catch (\Exception $e) {
            Log::error('Failed to get Outlook user profile', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Fetch Gmail emails by subject
     */
    private function fetchGmailEmailsBySubject($accessToken, $subject, $limit = 20)
    {
        try {
            $query = 'subject:"' . $subject . '"';

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/messages', [
                'q' => $query,
                'maxResults' => $limit
            ]);

            if (!$response->successful()) {
                return [];
            }

            $messages = $response->json()['messages'] ?? [];
            $emails = [];

            foreach ($messages as $message) {
                $messageDetail = $this->getGmailMessageDetail($accessToken, $message['id']);
                if ($messageDetail) {
                    $emails[] = $messageDetail;
                }
            }

            return $emails;
        } catch (\Exception $e) {
            Log::error('Failed to fetch Gmail emails by subject', [
                'error' => $e->getMessage(),
                'subject' => $subject
            ]);
            return [];
        }
    }

    /**
     * Get Gmail message detail
     */
    private function getGmailMessageDetail($accessToken, $messageId)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}");

            if (!$response->successful()) {
                return null;
            }

            $message = $response->json();
            $headers = $message['payload']['headers'] ?? [];

            $subject = '';
            $from = '';
            $to = '';
            $date = '';

            foreach ($headers as $header) {
                switch ($header['name']) {
                    case 'Subject':
                        $subject = $header['value'];
                        break;
                    case 'From':
                        $from = $header['value'];
                        break;
                    case 'To':
                        $to = $header['value'];
                        break;
                    case 'Date':
                        $date = $header['value'];
                        break;
                }
            }

            // Get email body
            $body = $this->getGmailMessageBody($message['payload']);

            return [
                'id' => $messageId,
                'subject' => $subject,
                'from' => $from,
                'to' => $to,
                'date' => $date,
                'body' => $body,
                'provider' => 'gmail',
                'thread_id' => $message['threadId'] ?? null
            ];
        } catch (\Exception $e) {
            Log::error('Failed to get Gmail message detail', [
                'error' => $e->getMessage(),
                'message_id' => $messageId
            ]);
            return null;
        }
    }

    /**
     * Extract body from Gmail message payload
     */
    private function getGmailMessageBody($payload)
    {
        if (isset($payload['body']['data'])) {
            return base64_decode(str_replace(['-', '_'], ['+', '/'], $payload['body']['data']));
        }

        if (isset($payload['parts'])) {
            foreach ($payload['parts'] as $part) {
                if ($part['mimeType'] === 'text/plain' && isset($part['body']['data'])) {
                    return base64_decode(str_replace(['-', '_'], ['+', '/'], $part['body']['data']));
                }
                if ($part['mimeType'] === 'text/html' && isset($part['body']['data'])) {
                    return base64_decode(str_replace(['-', '_'], ['+', '/'], $part['body']['data']));
                }
            }
        }

        return '';
    }

    /**
     * Fetch Outlook emails by subject
     */
    private function fetchOutlookEmailsBySubject($accessToken, $subject, $limit = 20)
    {
        try {
            $filter = "subject eq '" . addslashes($subject) . "'";

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://graph.microsoft.com/v1.0/me/messages', [
                '$filter' => $filter,
                '$top' => $limit,
                '$orderby' => 'receivedDateTime desc'
            ]);

            if (!$response->successful()) {
                return [];
            }

            $messages = $response->json()['value'] ?? [];
            $emails = [];

            foreach ($messages as $message) {
                $emails[] = [
                    'id' => $message['id'],
                    'subject' => $message['subject'],
                    'from' => $message['from']['emailAddress']['address'] ?? '',
                    'to' => implode(', ', array_map(function ($recipient) {
                        return $recipient['emailAddress']['address'];
                    }, $message['toRecipients'] ?? [])),
                    'date' => $message['receivedDateTime'],
                    'body' => $message['body']['content'] ?? '',
                    'provider' => 'outlook',
                    'conversation_id' => $message['conversationId'] ?? null
                ];
            }

            return $emails;
        } catch (\Exception $e) {
            Log::error('Failed to fetch Outlook emails by subject', [
                'error' => $e->getMessage(),
                'subject' => $subject
            ]);
            return [];
        }
    }

    /**
     * Check if Gmail token is expired
     */
    private function isGmailTokenExpired()
    {
        $expiresAt = Integration::getValue(Integration::PROVIDER_GMAIL, 'expires_at');

        if (!$expiresAt) {
            return true;
        }

        return now()->isAfter(\Carbon\Carbon::parse($expiresAt));
    }

    /**
     * Check if Outlook token is expired
     */
    private function isOutlookTokenExpired()
    {
        $expiresAt = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'expires_at');

        if (!$expiresAt) {
            return true;
        }

        return now()->isAfter(\Carbon\Carbon::parse($expiresAt));
    }

    
    /**
     * Refresh Outlook token
     */
    private function refreshOutlookToken()
    {
        try {
            $refreshToken = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'refresh_token');

            if (!$refreshToken) {
                return false;
            }

            $response = Http::asForm()->post('https://login.microsoftonline.com/common/oauth2/v2.0/token', [
                'client_id' => config('services.microsoft_email.client_id'),
                'client_secret' => config('services.microsoft_email.client_secret'),
                'refresh_token' => $refreshToken,
                'grant_type' => 'refresh_token',
                'scope' => 'https://graph.microsoft.com/mail.read'
            ]);

            if ($response->successful()) {
                $data = $response->json();
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'access_token', $data['access_token']);
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'expires_at', now()->addSeconds($data['expires_in'])->toISOString());
                return true;
            }

            return false;
        } catch (\Exception $e) {
            Log::error('Failed to refresh Outlook token', ['error' => $e->getMessage()]);
            return false;
        }
    }

    /**
     * Get integration status
     */
    public function getStatus()
    {
        try {
            $gmailStatus = Integration::getValue(Integration::PROVIDER_GMAIL, 'status');
            $outlookStatus = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'status');

            $gmailEmail = Integration::getValue(Integration::PROVIDER_GMAIL, 'email');
            $outlookEmail = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'email');

            return apiResponse(200, 'Integration status retrieved', [
                'gmail' => [
                    'connected' => $gmailStatus === 'connected',
                    'email' => $gmailEmail,
                    'connected_at' => Integration::getValue(Integration::PROVIDER_GMAIL, 'connected_at'),
                    'expires_at' => Integration::getValue(Integration::PROVIDER_GMAIL, 'expires_at'),
                ],
                'outlook' => [
                    'connected' => $outlookStatus === 'connected',
                    'email' => $outlookEmail,
                    'connected_at' => Integration::getValue(Integration::PROVIDER_OUTLOOK, 'connected_at'),
                    'expires_at' => Integration::getValue(Integration::PROVIDER_OUTLOOK, 'expires_at'),
                ]
            ]);
        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to get integration status', [
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * Disconnect Gmail for specific employee
     */
    public function disconnectGmailForEmployee(Request $request)
    {
        try {
            $employeeId = $request->get('employee_id') ?? auth()->id();
            
            if (!$employeeId) {
                return apiResponse(400, 'Employee ID is required');
            }

            $employee = \App\Models\Tenant\Employee::find($employeeId);
            if (!$employee) {
                return apiResponse(404, 'Employee not found');
            }

            // Clear Gmail integration data for this employee
            $keys = [
                'access_token', 'refresh_token', 'expires_in', 'expires_at', 
                'email', 'name', 'picture', 'user_id', 'connected_at', 'status',
                'webhook_status', 'webhook_topic', 'webhook_subscription', 'history_id',
                'webhook_status'
            ];

            foreach ($keys as $key) {
                Integration::where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->where('master_id', $employeeId)
                    ->delete();
            }

            Log::info('Gmail disconnected for employee', [
                'employee_id' => $employeeId,
                'employee_name' => $employee->first_name . ' ' . $employee->last_name
            ]);

            return apiResponse(200, 'Gmail disconnected successfully', [
                'employee_id' => $employeeId,
                'employee_name' => $employee->first_name . ' ' . $employee->last_name
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to disconnect Gmail for employee', [
                'employee_id' => $request->get('employee_id'),
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to disconnect Gmail', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Disconnect Gmail
     */
    public function disconnectGmail()
    {
        try {
            // Clear Gmail integration data
            $keys = ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'email', 'name', 'connected_at', 'status'];

            foreach ($keys as $key) {
                Integration::where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->delete();
            }

            return apiResponse(200, 'Gmail disconnected successfully');
        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to disconnect Gmail', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Disconnect Outlook
     */
    public function disconnectOutlook()
    {
        try {
            // Clear Outlook integration data
            $keys = ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'email', 'name', 'connected_at', 'status'];

            foreach ($keys as $key) {
                Integration::where('provider', Integration::PROVIDER_OUTLOOK)
                    ->where('key', $key)
                    ->delete();
            }

            return apiResponse(200, 'Outlook disconnected successfully');
        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to disconnect Outlook', [
                'error' => $e->getMessage()
            ]);
        }
    }
}
