<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Google\Client as GoogleClient;
use Microsoft\Graph\Graph;
use Microsoft\Graph\Model;

class EmailIntegrationController extends Controller
{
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
            // Option 1: Use Service Account (RECOMMENDED)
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
                'redirect_uri' => config('services.google_email.redirect_uri', url('/auth/google/callback')),
                'access_type' => 'offline',
                'prompt' => 'consent'
            ]);

            if ($response->successful()) {
                $data = $response->json();

                // Immediately refresh to get maximum expiry time
                if (isset($data['refresh_token'])) {
                    $refreshedData = $this->performGmailTokenRefresh($data['refresh_token']);
                    if ($refreshedData) {
                        $data['access_token'] = $refreshedData['access_token'];
                        $data['expires_in'] = $refreshedData['expires_in'];
                    }
                }

                Log::info('Successfully exchanged code for tokens', [
                    'has_refresh_token' => isset($data['refresh_token']),
                    'expires_in' => $data['expires_in']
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
                Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_at', now()->addSeconds($data['expires_in'])->toISOString());

                // Update refresh token if provided (Google sometimes issues new refresh tokens)
                if (isset($data['refresh_token'])) {
                    Integration::setValue(Integration::PROVIDER_GMAIL, 'refresh_token', $data['refresh_token']);
                }

                Log::info('Gmail token refreshed successfully', [
                    'expires_in' => $data['expires_in'],
                    'new_refresh_token_provided' => isset($data['refresh_token'])
                ]);

                return $data;
            }

            Log::error('Failed to refresh Gmail token', [
                'status' => $response->status(),
                'response' => $response->json()
            ]);

            return false;
        } catch (\Exception $e) {
            Log::error('Exception during Gmail token refresh', ['error' => $e->getMessage()]);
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
