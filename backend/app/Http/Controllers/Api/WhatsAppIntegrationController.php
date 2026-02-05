<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use App\Models\Tenant\WhatsAppPhoneNumber;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use App\Models\Tenant\WhatsAppWabaAccount;
use App\Models\Tenant\WhatsAppTemplate;
use Illuminate\Support\Facades\Storage;
use App\Helpers\DynamicTranslator;

class WhatsAppIntegrationController extends Controller
{
    /**
     * Save WhatsApp credentials from frontend Facebook login response
     */
    public function saveCredentials(Request $request)
    {
        try {
            $request->validate([
                'access_token' => 'required|string',
                'user_id' => 'required|string'
            ]);

            $shortLivedToken = $request->access_token;
            $userId = $request->user_id;

            // ✅ Use config values directly instead of querying app details
            $appId = config('services.meta.app_id');
            $appSecret = config('services.meta.app_secret');

            if (!$appId || !$appSecret) {
                return apiResponse(500, 'Meta App credentials not found in config.');
            }

            // ✅ Exchange short-lived token for long-lived token
            $longLivedTokenData = $this->exchangeForLongLivedToken($shortLivedToken, $appId, $appSecret);
            if (!$longLivedTokenData['success']) {
                return apiResponse(400, $longLivedTokenData['message'], [
                    'error' => $longLivedTokenData['error']
                ]);
            }

            $longLivedToken = $longLivedTokenData['data']['access_token'];
            $expiresIn = $longLivedTokenData['data']['expires_in'] ?? 5184000;

            // ✅ Get WhatsApp Business details using user token
            $businessDetails = $this->getWhatsAppBusinessDetails($longLivedToken);
            if (!$businessDetails['success']) {
                return apiResponse(400, $businessDetails['message'], [
                    'error' => $businessDetails['error']
                ]);
            }

            $data = $businessDetails['data'];
            $expiresAt = Carbon::now()->addSeconds($expiresIn);

            $credentials = [
                'access_token' => $longLivedToken,
                'token_expires_at' => $expiresAt->toISOString(),
                'token_expires_in' => $expiresIn,
                'facebook_user_id' => $userId,
                'app_id' => $appId,
                'app_secret' => $appSecret,
                'business_account_id' => $data['business_account_id'] ?? null,
                'verified_name' => $data['verified_name'] ?? null,
                'quality_rating' => $data['quality_rating'] ?? null,
                'webhook_verify_token' => $this->generateWebhookVerifyToken(),
                'status' => 'active',
                'last_token_refresh' => Carbon::now()->toISOString()
            ];

            foreach ($credentials as $key => $value) {
                if ($value !== null) {
                    Integration::setValue(Integration::PROVIDER_WHATSAPP, $key, $value);
                }
            }

            Integration::where('provider', Integration::PROVIDER_WHATSAPP)
                    ->where('key', 'access_token')
                    ->update(['connected_at' => now()]);

            // ✅ NEW: Automatically save phone numbers after successful credential save
            $phoneNumberResults = $this->autoSavePhoneNumbers($longLivedToken, $data['business_account_id']);

            // ✅ NEW: Automatically create webhook after successful credential save
            $webhookResults = $this->autoCreateWebhook($longLivedToken, $appId, $data['business_account_id']);
            $templateResults = [];
            // ✅ NEW: Fetch templates from WhatsApp and ensure utility template exists
            // $templateResults = $this->fetchAndEnsureUtilityTemplate($longLivedToken, $data['business_account_id']);

            //save whatsapp_business_id to master DB - companies table
            $currentUser = auth()->user();
            $identifier = $request->attributes->get('requestIdentifier');
    
            if ($currentUser && $data['business_account_id']) {
                // Query master database directly using specific connection
                $company = \App\Models\Company::where('identifier', $identifier)->first();
                
                if ($company) {
                    $company->update([
                        'whatsapp_business_id' => $data['business_account_id']
                    ]);
                    
                    Log::info('WhatsApp business ID saved to master database', [
                        'company_id' => $company->id,
                        'whatsapp_business_id' => $data['business_account_id']
                    ]);
                } else {
                    Log::warning('Company not found in master database', [
                        'user_id' => $currentUser->id,
                        'company_id' => $company->id ?? 'null'
                    ]);
                }
            }

            Log::info('WhatsApp credentials saved successfully', [
                'business_account_id' => $data['business_account_id'] ?? null,
                'expires_in_days' => round($expiresIn / 86400, 2),
                'phone_numbers_saved' => $phoneNumberResults['count'] ?? 0,
                'webhook_created' => $webhookResults['success'] ?? false,
                'templates_fetched' => $templateResults['templates_count'] ?? 0,
                'utility_template' => $templateResults['utility_action'] ?? 'none'
            ]);

            return apiResponse(200, 'WhatsApp credentials saved successfully', [
                'credentials' => array_merge($credentials, [
                    'expires_in_days' => round($expiresIn / 86400, 2),
                    'token_type' => 'long_lived'
                ]),
                'phone_numbers' => $phoneNumberResults,
                'webhook' => $webhookResults,
                'templates' => $templateResults
            ]);

        } catch (\Exception $e) {
            Log::error('Error saving WhatsApp credentials', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return apiResponse(500, 'Not Connected', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
 * Automatically create webhook for WhatsApp Business Account
 */
private function autoCreateWebhook(string $accessToken, string $appId, ?string $businessAccountId): array
{
    try {
        if (!$businessAccountId) {
            return [
                'success' => false,
                'message' => 'No business account ID available for webhook creation',
                'webhook_url' => null
            ];
        }

        // ✅ Generate App Access Token for webhook creation
        $appAccessTokenResult = $this->generateAppAccessToken($appId);
        if (!$appAccessTokenResult['success']) {
            return [
                'success' => false,
                'message' => 'Failed to generate app access token',
                'webhook_url' => null,
                'error' => $appAccessTokenResult['error']
            ];
        }

        $appAccessToken = $appAccessTokenResult['token'];

        // ✅ Use ONE master webhook URL for all tenants
        $webhookUrl = url('/api/whatsapp/webhook/master');
        
        // ✅ Use global verify token from config instead of tenant-specific
        $verifyToken = config('services.meta.webhook_verify_token', 'GHJSHUECCN13534FHCLDCfhsy');

        // ✅ First, check if webhook already exists for this app
        $existingWebhookResponse = Http::withToken($appAccessToken)
            ->get("https://graph.facebook.com/v23.0/{$appId}/subscriptions");

        $existingWebhooks = [];
        if ($existingWebhookResponse->successful()) {
            $existingWebhooks = $existingWebhookResponse->json()['data'] ?? [];
        }

        $webhookExists = false;
        $existingWebhookId = null;

        // Check if our webhook URL already exists
        foreach ($existingWebhooks as $webhook) {
            if (($webhook['callback_url'] ?? '') === $webhookUrl) {
                $webhookExists = true;
                $existingWebhookId = $webhook['id'] ?? null;
                break;
            }
        }

        if ($webhookExists) {
            Log::info('Webhook already exists, skipping creation', [
                'webhook_url' => $webhookUrl,
                'webhook_id' => $existingWebhookId,
                'business_account_id' => $businessAccountId
            ]);
            
            // Just subscribe this business account to the existing webhook
            $subscribeResult = $this->subscribeBusinessAccountToWebhook($accessToken, $businessAccountId);
            
            return [
                'success' => true,
                'message' => 'Using existing webhook',
                'webhook_url' => $webhookUrl,
                'webhook_id' => $existingWebhookId,
                'subscription_result' => $subscribeResult,
                'action' => 'existing'
            ];
        }

        // ✅ Create new webhook using App Access Token
        $createData = [
            'object' => 'whatsapp_business_account',
            'callback_url' => $webhookUrl,
            'fields' => 'messages,message_template_status_update',
            'verify_token' => $verifyToken
        ];

        Log::info('Creating webhook with data', [
            'url' => "https://graph.facebook.com/v23.0/{$appId}/subscriptions",
            'data' => $createData
        ]);

        $response = Http::withToken($appAccessToken)
            ->post("https://graph.facebook.com/v23.0/{$appId}/subscriptions", $createData);

        if (!$response->successful()) {
            $error = $response->json();

            Log::error('Failed to create webhook', [
                'business_account_id' => $businessAccountId,
                'webhook_url' => $webhookUrl,
                'error' => $error,
                'status_code' => $response->status()
            ]);
            
            // Check if this is actually a verification failure (webhook might exist)
            if (isset($error['error']['code']) && $error['error']['code'] == 2200) {
                // Webhook verification failed - might be route/method issue
                return [
                    'success' => false,
                    'message' => 'Webhook verification failed. Please check webhook endpoint configuration.',
                    'webhook_url' => $webhookUrl,
                    'error' => $error,
                    'debug_info' => [
                        'suggestion' => 'Ensure GET route exists for webhook verification',
                        'verify_token' => $verifyToken
                    ]
                ];
            }
            
            return [
                'success' => false,
                'message' => 'Failed to create webhook subscription',
                'webhook_url' => $webhookUrl,
                'error' => $error
            ];
        }

        $webhookData = $response->json();
        $newWebhookId = $webhookData['id'] ?? null;

        Log::info('Webhook creation response', [
            'webhook_data' => $webhookData,
            'webhook_id' => $newWebhookId
        ]);

        // ✅ Subscribe this specific business account to the webhook
        $subscribeResult = $this->subscribeBusinessAccountToWebhook($accessToken, $businessAccountId);

        // ✅ Store webhook information (only if not null)
        Integration::setValue(Integration::PROVIDER_WHATSAPP, 'webhook_url', $webhookUrl);
        Integration::setValue(Integration::PROVIDER_WHATSAPP, 'webhook_verify_token', $verifyToken);
        Integration::setValue(Integration::PROVIDER_WHATSAPP, 'webhook_created_at', now()->toISOString());
        
        // ✅ Only save webhook_id if it's not null
        if ($newWebhookId !== null) {
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'webhook_id', $newWebhookId);
        }

        Log::info('New WhatsApp webhook created successfully', [
            'business_account_id' => $businessAccountId,
            'webhook_url' => $webhookUrl,
            'webhook_id' => $newWebhookId
        ]);

        return [
            'success' => true,
            'message' => 'New webhook created successfully',
            'webhook_url' => $webhookUrl,
            'webhook_id' => $newWebhookId,
            'subscription_result' => $subscribeResult,
            'action' => 'created',
            'subscribed_fields' => ['messages', 'message_template_status_update']
        ];

    } catch (\Exception $e) {
        Log::error('Error creating WhatsApp webhook', [
            'business_account_id' => $businessAccountId,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);

        return [
            'success' => false,
            'message' => 'Error occurred while creating webhook',
            'webhook_url' => null,
            'error' => $e->getMessage()
        ];
    }
}

/**
 * Generate App Access Token for webhook operations
 */
private function generateAppAccessToken(string $appId): array
{
    try {
        $appSecret = config('services.meta.app_secret');
        
        if (!$appSecret) {
            return [
                'success' => false,
                'error' => 'App secret not found in config'
            ];
        }

        // Generate App Access Token using the format: {app-id}|{app-secret}
        $appAccessToken = $appId . '|' . $appSecret;

        // Verify the token by making a test request
        $verifyResponse = Http::withToken($appAccessToken)
            ->get("https://graph.facebook.com/v23.0/{$appId}", [
                'fields' => 'id,name'
            ]);

        if (!$verifyResponse->successful()) {
            Log::error('App Access Token verification failed', [
                'app_id' => $appId,
                'error' => $verifyResponse->json()
            ]);
            
            return [
                'success' => false,
                'error' => 'Invalid app access token'
            ];
        }

        Log::info('App Access Token generated and verified successfully', [
            'app_id' => $appId
        ]);

        return [
            'success' => true,
            'token' => $appAccessToken
        ];

    } catch (\Exception $e) {
        Log::error('Error generating app access token', [
            'app_id' => $appId,
            'error' => $e->getMessage()
        ]);

        return [
            'success' => false,
            'error' => $e->getMessage()
        ];
    }
}

    /**
     * Subscribe business account to webhook
     */
    private function subscribeBusinessAccountToWebhook(string $accessToken, string $businessAccountId): array
    {
        try {
            $subscribeResponse = Http::withToken($accessToken)
                ->post("https://graph.facebook.com/v23.0/{$businessAccountId}/subscribed_apps", [
                    'subscribed_fields' => 'messages,message_template_status_update'
                ]);

            if (!$subscribeResponse->successful()) {
                $error = $subscribeResponse->json();
                Log::warning('Failed to subscribe business account to webhook', [
                    'business_account_id' => $businessAccountId,
                    'error' => $error
                ]);

                return [
                    'success' => false,
                    'message' => 'Failed to subscribe business account',
                    'error' => $error
                ];
            }

            Log::info('Business account subscribed to webhook successfully', [
                'business_account_id' => $businessAccountId
            ]);

            return [
                'success' => true,
                'message' => 'Business account subscribed successfully'
            ];

        } catch (\Exception $e) {
            Log::error('Error subscribing business account to webhook', [
                'business_account_id' => $businessAccountId,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error subscribing business account',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Automatically save phone numbers from Facebook Business Account
     */
    private function autoSavePhoneNumbers(string $accessToken, ?string $businessAccountId): array
    {
        try {
            if (!$businessAccountId) {
                return [
                    'success' => false,
                    'message' => 'No business account ID available',
                    'count' => 0,
                    'phone_numbers' => []
                ];
            }

            // Get phone numbers from Facebook
            $response = Http::withToken($accessToken)
                ->get("https://graph.facebook.com/v23.0/{$businessAccountId}/phone_numbers");

            if (!$response->successful()) {
                Log::error('Failed to fetch phone numbers from Facebook', [
                    'business_account_id' => $businessAccountId,
                    'error' => $response->json()
                ]);

                return [
                    'success' => false,
                    'message' => 'Failed to fetch phone numbers from Facebook',
                    'count' => 0,
                    'phone_numbers' => []
                ];
            }

            $facebookPhoneNumbers = $response->json()['data'] ?? [];
            
            if (empty($facebookPhoneNumbers)) {
                return [
                    'success' => true,
                    'message' => 'No phone numbers found in Facebook Business Account',
                    'count' => 0,
                    'phone_numbers' => []
                ];
            }

            $savedPhoneNumbers = [];
            $errorCount = 0;

            foreach ($facebookPhoneNumbers as $fbPhoneNumber) {
                try {
                    $displayPhoneNumber = $fbPhoneNumber['display_phone_number'] ?? null;
                    
                    if (!$displayPhoneNumber) {
                        $errorCount++;
                        continue;
                    }

                    // Check if phone number already exists
                    $existingPhoneNumber = WhatsAppPhoneNumber::where('phone_number_id', $fbPhoneNumber['id'])->first();
                    
                    if ($existingPhoneNumber) {
                        // Update existing phone number with latest Facebook data
                        $this->updateExistingPhoneNumber($existingPhoneNumber, $fbPhoneNumber);
                        $savedPhoneNumbers[] = [
                            'action' => 'updated',
                            'phone_number' => $existingPhoneNumber->display_phone_number,
                            'id' => $existingPhoneNumber->id
                        ];
                    } else {
                        // Create new phone number
                        $newPhoneNumber = $this->createPhoneNumberFromFacebookData($fbPhoneNumber);
                        
                        if ($newPhoneNumber) {
                            $savedPhoneNumbers[] = [
                                'action' => 'created',
                                'phone_number' => $newPhoneNumber->display_phone_number,
                                'id' => $newPhoneNumber->id
                            ];
                        } else {
                            $errorCount++;
                        }
                    }

                } catch (\Exception $e) {
                    Log::error('Error processing individual phone number', [
                        'phone_data' => $fbPhoneNumber,
                        'error' => $e->getMessage()
                    ]);
                    $errorCount++;
                }
            }

            //make inactive all
            $isPhoneExists = WhatsAppPhoneNumber::exists();
            if ($isPhoneExists) {
                WhatsAppPhoneNumber::query()->update(['is_active' => false]);
            }


            // If this is the first phone number, make it active
            if (count($savedPhoneNumbers) > 0) {
                $activeCount = WhatsAppPhoneNumber::where('is_active', true)->where('business_account_id', $businessAccountId)->count();
                if ($activeCount === 0) {
                    // Priority: 1) VERIFIED phone numbers first, 2) Latest created
                    $firstPhoneNumber = WhatsAppPhoneNumber::where('code_verification_status', 'VERIFIED')
                        ->where('business_account_id', $businessAccountId)
                        ->latest()
                        ->first();
                    
                    // If no VERIFIED phone number found, get the latest one
                    if (!$firstPhoneNumber) {
                        $firstPhoneNumber = WhatsAppPhoneNumber::where('business_account_id', $businessAccountId)->latest()->first();
                    }
                    
                    if ($firstPhoneNumber) {
                        $firstPhoneNumber->update(['is_active' => true]);
                        
                        Log::info('Auto-activated WhatsApp phone number', [
                            'phone_number_id' => $firstPhoneNumber->phone_number_id,
                            'display_phone_number' => $firstPhoneNumber->display_phone_number,
                            'verification_status' => $firstPhoneNumber->code_verification_status,
                            'reason' => $firstPhoneNumber->code_verification_status === 'VERIFIED' ? 'verified_status' : 'latest_created'
                        ]);
                    }
                }
            }

            return [
                'success' => true,
                'message' => count($savedPhoneNumbers) > 0 
                    ? 'Phone numbers processed successfully' 
                    : 'No new phone numbers to save',
                'count' => count($savedPhoneNumbers),
                'phone_numbers' => $savedPhoneNumbers,
                'errors' => $errorCount
            ];

        } catch (\Exception $e) {
            Log::error('Error in autoSavePhoneNumbers', [
                'business_account_id' => $businessAccountId,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while saving phone numbers',
                'count' => 0,
                'phone_numbers' => [],
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Fetch templates from WhatsApp and ensure utility template exists
     */
    private function fetchAndEnsureUtilityTemplate(string $accessToken, ?string $businessAccountId): array
    {
        try {
            if (!$businessAccountId) {
                return [
                    'success' => false,
                    'message' => 'No business account ID available',
                    'templates_count' => 0,
                    'utility_action' => 'skipped'
                ];
            }

            // Step 1: Fetch all templates from WhatsApp API
            Log::info('Fetching templates from WhatsApp API', [
                'business_account_id' => $businessAccountId
            ]);

            $response = Http::withToken($accessToken)
                ->get("https://graph.facebook.com/v23.0/{$businessAccountId}/message_templates", [
                    'limit' => 100
                ]);

            if (!$response->successful()) {
                Log::error('Failed to fetch templates from WhatsApp', [
                    'business_account_id' => $businessAccountId,
                    'error' => $response->json()
                ]);

                return [
                    'success' => false,
                    'message' => 'Failed to fetch templates from WhatsApp',
                    'templates_count' => 0,
                    'utility_action' => 'fetch_failed',
                    'error' => $response->json()
                ];
            }

            $whatsappTemplates = $response->json()['data'] ?? [];
            $syncedCount = 0;
            $hasUtilityTemplate = false;

            // Step 2: Sync templates to database
            foreach ($whatsappTemplates as $whatsappTemplate) {
                try {
                    // Check if this is a utility template
                    if (strtoupper($whatsappTemplate['category'] ?? '') === 'UTILITY') {
                        $hasUtilityTemplate = true;
                    }

                    // Sync template to database
                    WhatsAppTemplate::updateOrCreate(
                        [
                            'template_id' => $whatsappTemplate['id'],
                            'business_account_id' => $businessAccountId
                        ],
                        [
                            'name' => $whatsappTemplate['name'],
                            'language' => $whatsappTemplate['language'] ?? 'en',
                            'category' => strtoupper($whatsappTemplate['category'] ?? 'MARKETING'),
                            'status' => strtoupper($whatsappTemplate['status'] ?? 'PENDING'),
                            'components' => $whatsappTemplate['components'] ?? [],
                            'rejection_reason' => $whatsappTemplate['rejected_reason'] ?? null,
                        ]
                    );

                    $syncedCount++;
                } catch (\Exception $e) {
                    Log::warning('Failed to sync individual template', [
                        'template_id' => $whatsappTemplate['id'] ?? 'unknown',
                        'error' => $e->getMessage()
                    ]);
                }
            }

            Log::info('Templates synced from WhatsApp', [
                'business_account_id' => $businessAccountId,
                'total_fetched' => count($whatsappTemplates),
                'synced_count' => $syncedCount,
                'has_utility_template' => $hasUtilityTemplate
            ]);

            // Step 3: Check if utility template exists, create if not
            if ($hasUtilityTemplate) {
                return [
                    'success' => true,
                    'message' => 'Templates fetched successfully. Utility template exists.',
                    'templates_count' => $syncedCount,
                    'utility_action' => 'existing',
                    'has_utility' => true
                ];
            }

            // Step 4: Create default utility template
            Log::info('No utility template found, creating default one', [
                'business_account_id' => $businessAccountId
            ]);

            $templateName = 'crm_notification_' . time();
            $templateData = [
                'name' => $templateName,
                'language' => 'en', 
                'category' => 'UTILITY',
                'components' => [
                    [
                        'type' => 'BODY',
                        'text' => 'Hi {{1}}, this is an important notification from {{2}}. {{3}}'
                    ]
                ]
            ];

            $createResponse = Http::withToken($accessToken)
                ->post("https://graph.facebook.com/v23.0/{$businessAccountId}/message_templates", $templateData);

            if (!$createResponse->successful()) {
                $error = $createResponse->json();
                Log::error('Failed to create utility template', [
                    'business_account_id' => $businessAccountId,
                    'error' => $error
                ]);

                return [
                    'success' => true, // Templates were fetched successfully
                    'message' => 'Templates fetched but failed to create utility template',
                    'templates_count' => $syncedCount,
                    'utility_action' => 'create_failed',
                    'has_utility' => false,
                    'error' => $error
                ];
            }

            $responseData = $createResponse->json();
            $templateId = $responseData['id'] ?? null;

            // Save new template to database
            $template = WhatsAppTemplate::create([
                'template_id' => $templateId,
                'name' => $templateName,
                'language' => 'en',
                'category' => 'UTILITY',
                'status' => 'PENDING',
                'components' => $templateData['components'],
                'business_account_id' => $businessAccountId,
            ]);

            Log::info('Default utility template created successfully', [
                'business_account_id' => $businessAccountId,
                'template_id' => $templateId,
                'template_name' => $templateName,
                'local_id' => $template->id
            ]);

            return [
                'success' => true,
                'message' => 'Templates fetched and default utility template created',
                'templates_count' => $syncedCount + 1, // Include the newly created template
                'utility_action' => 'created',
                'has_utility' => true,
                'utility_template' => [
                    'id' => $template->id,
                    'template_id' => $templateId,
                    'name' => $templateName,
                    'status' => 'PENDING',
                    'category' => 'UTILITY'
                ]
            ];

        } catch (\Exception $e) {
            Log::error('Error in fetchAndEnsureUtilityTemplate', [
                'business_account_id' => $businessAccountId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while fetching templates',
                'templates_count' => 0,
                'utility_action' => 'error',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Update existing phone number with latest Facebook data
     */
    private function updateExistingPhoneNumber(WhatsAppPhoneNumber $phoneNumber, array $fbPhoneNumber): void
    {
        try {
            // ✅ Clean the phone number from Facebook data
            $displayPhoneNumber = $fbPhoneNumber['display_phone_number'];
            $cleanPhoneNumber = ltrim($displayPhoneNumber, '+');
            
            $countryInfo = $this->parsePhoneNumberCountry($displayPhoneNumber);
            $messagingLimit = $this->getMessagingLimit($fbPhoneNumber['throughput'] ?? []);

            // ✅ Get business account ID from Integration table
            $businessAccountId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');

            $phoneNumber->update([
                'business_account_id' => $businessAccountId,
                'display_phone_number' => $cleanPhoneNumber,
                'verified_name' => $fbPhoneNumber['verified_name'] ?? $phoneNumber->verified_name,
                'quality_rating' => $fbPhoneNumber['quality_rating'] ?? $phoneNumber->quality_rating,
                'messaging_limit_per_24h' => $messagingLimit,
                'throughput_level' => $fbPhoneNumber['throughput']['level'] ?? $phoneNumber->throughput_level,
                'code_verification_status' => $fbPhoneNumber['code_verification_status'] ?? $phoneNumber->code_verification_status,
                'is_business_verified' => in_array(($fbPhoneNumber['code_verification_status'] ?? 'NOT_VERIFIED'), ['VERIFIED', 'EXPIRED']),
                'facebook_data' => $fbPhoneNumber,
                'last_verified_at' => now()
            ]);

            Log::info('Phone number updated from Facebook data', [
                'phone_number_id' => $phoneNumber->phone_number_id,
                'business_account_id' => $phoneNumber->business_account_id,
                'display_phone_number' => $phoneNumber->display_phone_number,
                'original_facebook_number' => $displayPhoneNumber
            ]);

        } catch (\Exception $e) {
            Log::error('Error updating existing phone number', [
                'phone_number_id' => $phoneNumber->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Create new phone number from Facebook data
     */
    private function createPhoneNumberFromFacebookData(array $fbPhoneNumber): ?WhatsAppPhoneNumber
    {
        try {
            $displayPhoneNumber = $fbPhoneNumber['display_phone_number'];
            
            // Clean phone number before saving
            $cleanPhoneNumber = ltrim($displayPhoneNumber, '+');
            
            $countryInfo = $this->parsePhoneNumberCountry($displayPhoneNumber);
            $messagingLimit = $this->getMessagingLimit($fbPhoneNumber['throughput'] ?? []);

            // Get business account ID from Integration table
            $businessAccountId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');

            $phoneNumber = WhatsAppPhoneNumber::create([
                'phone_number_id' => $fbPhoneNumber['id'],
                'business_account_id' => $businessAccountId, // ✅ Add business account ID
                'display_phone_number' => $cleanPhoneNumber, // ✅ Save cleaned number
                'country_code' => $countryInfo['country_code'],
                'country_name' => $countryInfo['country_name'],
                'verified_name' => $fbPhoneNumber['verified_name'] ?? null,
                'business_name' => $fbPhoneNumber['verified_name'] ?? null,
                'quality_rating' => $fbPhoneNumber['quality_rating'] ?? 'UNKNOWN',
                'messaging_limit_per_24h' => $messagingLimit,
                'throughput_level' => $fbPhoneNumber['throughput']['level'] ?? 'STANDARD',
                'platform_type' => $fbPhoneNumber['platform_type'] ?? 'CLOUD_API',
                'code_verification_status' => $fbPhoneNumber['code_verification_status'] ?? 'NOT_VERIFIED',
                'is_active' => false,
                'is_business_verified' => in_array(($fbPhoneNumber['code_verification_status'] ?? 'NOT_VERIFIED'), ['VERIFIED', 'EXPIRED']),
                'facebook_data' => $fbPhoneNumber,
                'last_verified_at' => now()
            ]);

            Log::info('New WhatsApp phone number created from Facebook data', [
                'phone_number_id' => $phoneNumber->phone_number_id,
                'business_account_id' => $phoneNumber->business_account_id,
                'display_phone_number' => $phoneNumber->display_phone_number,
                'original_facebook_number' => $displayPhoneNumber,
                'country' => $countryInfo['country_name']
            ]);

            return $phoneNumber;

        } catch (\Exception $e) {
            Log::error('Error creating phone number from Facebook data', [
                'facebook_data' => $fbPhoneNumber,
                'error' => $e->getMessage()
            ]);

            return null;
        }
    }

    /**
     * Parse country information from phone number
     */
    private function parsePhoneNumberCountry(string $phoneNumber): array
    {
        try {
            // Check if libphonenumber is available
            if (class_exists('\libphonenumber\PhoneNumberUtil')) {
                $phoneUtil = \libphonenumber\PhoneNumberUtil::getInstance();
                $numberProto = $phoneUtil->parse($phoneNumber, null);
                
                $countryCode = $phoneUtil->getRegionCodeForNumber($numberProto);
                $countryName = $this->getCountryName($countryCode);

                return [
                    'country_code' => $countryCode,
                    'country_name' => $countryName
                ];
            }
        } catch (\Exception $e) {
            // Continue to fallback if libphonenumber fails
        }

        // Fallback for common country codes
        $fallbackCountries = [
            '1' => ['code' => 'US', 'name' => 'United States'],
            '44' => ['code' => 'GB', 'name' => 'United Kingdom'],
            '91' => ['code' => 'IN', 'name' => 'India'],
            '86' => ['code' => 'CN', 'name' => 'China'],
            '49' => ['code' => 'DE', 'name' => 'Germany'],
            '33' => ['code' => 'FR', 'name' => 'France'],
            '81' => ['code' => 'JP', 'name' => 'Japan'],
            '971' => ['code' => 'AE', 'name' => 'United Arab Emirates'],
            '966' => ['code' => 'SA', 'name' => 'Saudi Arabia'],
            '971' => ['code' => 'AE', 'name' => 'United Arab Emirates'],
            '234' => ['code' => 'NG', 'name' => 'Nigeria'],
            '27' => ['code' => 'ZA', 'name' => 'South Africa'],
        ];

        // Extract country code from phone number
        $cleanPhone = ltrim($phoneNumber, '+');
        foreach ($fallbackCountries as $prefix => $country) {
            if (str_starts_with($cleanPhone, $prefix)) {
                return [
                    'country_code' => $country['code'],
                    'country_name' => $country['name']
                ];
            }
        }

        return [
            'country_code' => 'UNKNOWN',
            'country_name' => 'Unknown Country'
        ];
    }

    /**
     * Get country name from country code
     */
    private function getCountryName(string $countryCode): string
    {
        $countries = [
            'US' => 'United States', 'GB' => 'United Kingdom', 'CA' => 'Canada',
            'AU' => 'Australia', 'DE' => 'Germany', 'FR' => 'France', 'ES' => 'Spain',
            'IT' => 'Italy', 'BR' => 'Brazil', 'MX' => 'Mexico', 'AR' => 'Argentina',
            'IN' => 'India', 'JP' => 'Japan', 'KR' => 'South Korea', 'CN' => 'China',
            'SG' => 'Singapore', 'AE' => 'United Arab Emirates', 'SA' => 'Saudi Arabia',
            'ZA' => 'South Africa', 'NG' => 'Nigeria', 'EG' => 'Egypt', 'KE' => 'Kenya',
            'GH' => 'Ghana', 'ZM' => 'Zambia', 'ZW' => 'Zimbabwe', 'SD' => 'Sudan'
        ];

        return $countries[$countryCode] ?? 'Unknown Country';
    }

    /**
     * Get messaging limit based on throughput level
     */
    private function getMessagingLimit(array $throughput): int
    {
        $level = $throughput['level'] ?? 'STANDARD';

        return match(strtoupper($level)) {
            'HIGH' => 10000,
            'VERY_HIGH' => 100000,
            'STANDARD' => 1000,
            default => 1000
        };
    }

    /**
     * Exchange short-lived token for long-lived token
     */
    private function exchangeForLongLivedToken(string $shortLivedToken, string $appId, string $appSecret): array
    {
        try {
            $response = Http::get('https://graph.facebook.com/v23.0/oauth/access_token', [
                'grant_type' => 'fb_exchange_token',
                'client_id' => $appId,
                'client_secret' => $appSecret,
                'fb_exchange_token' => $shortLivedToken
            ]);

            if ($response->successful()) {
                return ['success' => true, 'data' => $response->json()];
            }

            return [
                'success' => false,
                'message' => 'Failed to exchange for long-lived token',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'message' => 'Error exchanging token',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Refresh existing long-lived token
     */
    public function refreshToken(): array
    {
        try {
            // Get current credentials
            $currentToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            $appId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_id');
            $appSecret = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_secret');

            if (!$currentToken || !$appId || !$appSecret) {
                throw new \Exception('Missing required credentials for token refresh');
            }

            // Exchange current token for new long-lived token
            $refreshResult = $this->exchangeForLongLivedToken($currentToken, $appId, $appSecret);

            if (!$refreshResult['success']) {
                throw new \Exception('Failed to refresh token: ' . json_encode($refreshResult['error']));
            }

            $newTokenData = $refreshResult['data'];
            $newToken = $newTokenData['access_token'];
            $expiresIn = $newTokenData['expires_in'] ?? 5184000;
            $expiresAt = Carbon::now()->addSeconds($expiresIn);

            // Update token and refresh timestamp
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'access_token', $newToken);
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'token_expires_at', $expiresAt->toISOString());
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'token_expires_in', $expiresIn);
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'last_token_refresh', Carbon::now()->toISOString());

            if (isset($newTokenData['refresh_token'])) {
                Integration::setValue(Integration::PROVIDER_WHATSAPP, 'refresh_token', $newTokenData['refresh_token']);
            }

            Log::info('WhatsApp token refreshed successfully', [
                'new_expires_at' => $expiresAt->toISOString(),
                'expires_in_days' => round($expiresIn / 86400, 2)
            ]);

            return [
                'success' => true,
                'message' => 'Token refreshed successfully',
                'data' => [
                    'new_expires_at' => $expiresAt->toISOString(),
                    'expires_in_days' => round($expiresIn / 86400, 2)
                ]
            ];

        } catch (\Exception $e) {
            Log::error('Error refreshing WhatsApp token', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Failed to refresh token',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get token status and expiration info
     */
    public function getTokenStatus()
    {
        try {
            $tokenExpiresAt = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'token_expires_at');
            $lastRefresh = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'last_token_refresh');
            
            if (!$tokenExpiresAt) {
                return apiResponse(404, 'No token expiration info found');
            }

            $expiresAt = Carbon::parse($tokenExpiresAt);
            $now = Carbon::now();
            $daysUntilExpiry = $now->diffInDays($expiresAt, false);
            $hoursUntilExpiry = $now->diffInHours($expiresAt, false);

            $status = [
                'expires_at' => $expiresAt->toISOString(),
                'days_until_expiry' => round($daysUntilExpiry, 1),
                'hours_until_expiry' => round($hoursUntilExpiry, 1),
                'is_expired' => $expiresAt->isPast(),
                'needs_refresh_soon' => $daysUntilExpiry <= 7, // Refresh if expires within 7 days
                'last_refresh' => $lastRefresh ? Carbon::parse($lastRefresh)->toISOString() : null
            ];

            return apiResponse(200, 'Token status retrieved', $status);

        } catch (\Exception $e) {
            return apiResponse(500, 'Error getting token status', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get WhatsApp Business details (works for public users)
     */
    private function getWhatsAppBusinessDetails(string $accessToken): array
{
    try {
        // ✅ 1. Get all business accounts
        $businessResponse = Http::get('https://graph.facebook.com/v23.0/me/businesses', [
            'access_token' => $accessToken
        ]);

        if (!$businessResponse->successful()) {
            return [
                'success' => false,
                'message' => 'Failed to get business accounts',
                'error' => $businessResponse->json()
            ];
        }

        $businesses = $businessResponse->json()['data'] ?? [];
        if (empty($businesses)) {
            return [
                'success' => false,
                'message' => 'No business accounts found for this user',
                'error' => 'No businesses found'
            ];
        }

        // ✅ 2. Try fetching WhatsApp Business Accounts (owned + client)
        $whatsappAccounts = [];

        foreach ($businesses as $business) {
            $businessId = $business['id'];

            // Owned WABAs
            $ownedResponse = Http::get("https://graph.facebook.com/v23.0/{$businessId}/owned_whatsapp_business_accounts", [
                'access_token' => $accessToken
            ]);
            if ($ownedResponse->successful()) {
                $ownedData = $ownedResponse->json()['data'] ?? [];
                $whatsappAccounts = array_merge($whatsappAccounts, $ownedData);
            }

            // Client WABAs
            $clientResponse = Http::get("https://graph.facebook.com/v23.0/{$businessId}/client_whatsapp_business_accounts", [
                'access_token' => $accessToken
            ]);
            if ($clientResponse->successful()) {
                $clientData = $clientResponse->json()['data'] ?? [];
                $whatsappAccounts = array_merge($whatsappAccounts, $clientData);
            }
        }

        if (empty($whatsappAccounts)) {
            return [
                'success' => false,
                'message' => 'No WhatsApp Business accounts found for this user',
                'error' => 'No WABAs found under accessible businesses'
            ];
        }

        // ✅ 3. Use the first WABA (or modify to pick a specific one)
        $whatsappBusinessAccountId = $whatsappAccounts[0]['id'];

        // ✅ 4. Get phone numbers for that WABA
        $phoneResponse = Http::get("https://graph.facebook.com/v23.0/{$whatsappBusinessAccountId}/phone_numbers", [
            'access_token' => $accessToken
        ]);

        if (!$phoneResponse->successful()) {
            return [
                'success' => false,
                'message' => 'Failed to fetch phone numbers for WABA',
                'error' => $phoneResponse->json()
            ];
        }

        $phoneNumbers = $phoneResponse->json()['data'] ?? [];
        $phoneData = !empty($phoneNumbers) ? $phoneNumbers[0] : [];

        // ✅ 5. Return structured data
        return [
            'success' => true,
            'data' => [
                'business_account_id' => $whatsappBusinessAccountId,
                'phone_number_id' => $phoneData['id'] ?? null,
                'display_phone_number' => $phoneData['display_phone_number'] ?? null,
                'verified_name' => $phoneData['verified_name'] ?? null,
                'quality_rating' => $phoneData['quality_rating'] ?? null
            ]
        ];

    } catch (\Exception $e) {
        Log::error('Error getting WhatsApp business details', [
            'error' => $e->getMessage()
        ]);

        return [
            'success' => false,
            'message' => 'Error occurred while fetching business details',
            'error' => $e->getMessage()
        ];
    }
}

    /**
     * Get WhatsApp integration status and credentials
     */
    public function getStatus()
    {
        try {
            $isConnected = Integration::isWhatsAppConnected();
            
            if (!$isConnected) {
                return apiResponse(200, 'WhatsApp not connected', [
                    'connected' => false,
                    'credentials' => []
                ]);
            }

            $credentials = Integration::getWhatsAppCredentials();

            return apiResponse(200, 'WhatsApp integration status', [
                'connected' => true,
                'credentials' => $credentials
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'Error getting WhatsApp status', [
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * Get available WABA accounts for user selection
     */
    public function getAvailableWabaAccounts(Request $request)
    {
        try {
            $request->validate([
                'access_token' => 'required|string',
                'user_id' => 'required|string'
            ]);

            $accessToken = $request->access_token;
            
            // Get WABA accounts from Facebook
            $wabaDetails = $this->getWabaAccountsFromFacebook($accessToken);
            
            if (!$wabaDetails['success']) {
                return apiResponse(400, $wabaDetails['message'], [
                    'error' => $wabaDetails['error']
                ]);
            }

            // Store WABA accounts in database
            $this->storeWabaAccounts($wabaDetails['data']['waba_accounts']);

            return apiResponse(200, 'Available WABA accounts retrieved', [
                'waba_accounts' => $wabaDetails['data']['waba_accounts'],
                'total_count' => count($wabaDetails['data']['waba_accounts'])
            ]);

        } catch (\Exception $e) {
            Log::error('Error getting available WABA accounts', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to get available WABA accounts', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get WABA accounts from Facebook API
     */
    private function getWabaAccountsFromFacebook(string $accessToken): array
    {
        try {
            // Get all business accounts
            $businessResponse = Http::get('https://graph.facebook.com/v23.0/me/businesses', [
                'access_token' => $accessToken,
                'fields' => 'id,name,verification_status'
            ]);

            if (!$businessResponse->successful()) {
                return [
                    'success' => false,
                    'message' => 'Failed to get business accounts',
                    'error' => $businessResponse->json()
                ];
            }

            $businesses = $businessResponse->json()['data'] ?? [];
            $wabaAccounts = [];

            foreach ($businesses as $business) {
                $businessId = $business['id'];
                $businessWabas = [];

                // Get owned WABAs
                $ownedResponse = Http::get("https://graph.facebook.com/v23.0/{$businessId}/owned_whatsapp_business_accounts", [
                    'access_token' => $accessToken
                ]);
                if ($ownedResponse->successful()) {
                    $ownedWabas = $ownedResponse->json()['data'] ?? [];
                    foreach ($ownedWabas as $waba) {
                        $waba['ownership_type'] = 'owned';
                        $waba['business_info'] = $business;
                        $businessWabas[] = $waba;
                    }
                }

                // Get client WABAs
                $clientResponse = Http::get("https://graph.facebook.com/v23.0/{$businessId}/client_whatsapp_business_accounts", [
                    'access_token' => $accessToken
                ]);
                if ($clientResponse->successful()) {
                    $clientWabas = $clientResponse->json()['data'] ?? [];
                    foreach ($clientWabas as $waba) {
                        $waba['ownership_type'] = 'client';
                        $waba['business_info'] = $business;
                        $businessWabas[] = $waba;
                    }
                }

                // Process each WABA
                foreach ($businessWabas as $waba) {
                    // Get phone numbers for this WABA
                    $phoneResponse = Http::get("https://graph.facebook.com/v23.0/{$waba['id']}/phone_numbers", [
                        'access_token' => $accessToken
                    ]);
                    
                    $phoneNumbers = [];
                    if ($phoneResponse->successful()) {
                        $phoneNumbers = $phoneResponse->json()['data'] ?? [];
                    }

                    $wabaAccounts[] = [
                        'waba_id' => $waba['id'],
                        'business_id' => $businessId,
                        'business_name' => $business['name'],
                        'waba_name' => $waba['name'] ?? $business['name'],
                        'verification_status' => $business['verification_status'] ?? 'not_verified',
                        'ownership_type' => $waba['ownership_type'],
                        'phone_numbers' => $phoneNumbers,
                        'phone_count' => count($phoneNumbers),
                        'currency' => $waba['currency'] ?? 'USD',
                        'timezone_id' => $waba['timezone_id'] ?? '1',
                        'is_recommended' => $business['verification_status'] === 'verified',
                        'facebook_data' => $waba
                    ];
                }
            }

            if (empty($wabaAccounts)) {
                return [
                    'success' => false,
                    'message' => 'No WhatsApp Business accounts found',
                    'error' => 'No WABAs found under accessible businesses'
                ];
            }

            // Sort by recommendation (verified first, then by phone count)
            usort($wabaAccounts, function($a, $b) {
                if ($a['is_recommended'] !== $b['is_recommended']) {
                    return $b['is_recommended'] ? 1 : -1;
                }
                return $b['phone_count'] - $a['phone_count'];
            });

            return [
                'success' => true,
                'data' => [
                    'waba_accounts' => $wabaAccounts
                ]
            ];

        } catch (\Exception $e) {
            Log::error('Error getting WABA accounts from Facebook', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while fetching WABA accounts',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Store WABA accounts in database
     */
    private function storeWabaAccounts(array $wabaAccounts): void
    {
        try {
            $lastWabaId = null;
            foreach ($wabaAccounts as $wabaData) {
                 $waba = WhatsAppWabaAccount::updateOrCreate(
                    ['waba_id' => $wabaData['waba_id']],
                    [
                        'business_id' => $wabaData['business_id'],
                        'business_name' => $wabaData['business_name'],
                        'waba_name' => $wabaData['waba_name'],
                        'verification_status' => $wabaData['verification_status'],
                        'ownership_type' => $wabaData['ownership_type'],
                        'phone_count' => $wabaData['phone_count'],
                        'currency' => $wabaData['currency'],
                        'timezone_id' => $wabaData['timezone_id'],
                        'phone_numbers' => $wabaData['phone_numbers'],
                        'facebook_data' => $wabaData['facebook_data']
                    ]
                );

                // remember last processed WABA id
                $lastWabaId = $waba->waba_id;
            }

            Log::info('WABA accounts stored successfully', [
                'count' => count($wabaAccounts)
            ]);


            // If no WABA is currently selected, set the last processed one as selected
            try {
                $anySelected = WhatsAppWabaAccount::where('is_selected', true)->exists();

                if (!$anySelected && $lastWabaId) {
                    // Ensure single selection: clear any selected flags (precaution)
                    WhatsAppWabaAccount::query()->where('is_selected', true)->update(['is_selected' => false]);

                    $toSelect = WhatsAppWabaAccount::where('waba_id', $lastWabaId)->first();
                    if ($toSelect) {
                        $toSelect->update(['is_selected' => true]);

                        // Persist selected WABA in Integration table so downstream flows have business_account_id
                        Integration::setValue(Integration::PROVIDER_WHATSAPP, 'business_account_id', $lastWabaId);

                        Log::info('Auto-selected last WABA because none was selected', [
                            'waba_id' => $lastWabaId,
                            'waba_name' => $toSelect->waba_name ?? null
                        ]);
                    } else {
                        Log::warning('Could not find last processed WABA to select', [
                            'last_waba_id' => $lastWabaId
                        ]);
                    }
                }
            } catch (\Exception $e) {
                Log::error('Error auto-selecting last WABA', [
                    'error' => $e->getMessage(),
                    'last_waba_id' => $lastWabaId
                ]);
            }

            

        } catch (\Exception $e) {
            Log::error('Error storing WABA accounts', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Select WABA account for integration
     */
    public function selectWabaAccount(Request $request)
    {
        try {
            $request->validate([
                'waba_id' => 'required|string',
                'access_token' => 'required|string',
                'user_id' => 'required|string'
            ]);

            $wabaId = $request->waba_id;
            $wabaName = $request->input('waba_name');
            $accessToken = $request->access_token;
            $userId = $request->user_id;

            // Find the WABA account
            $wabaAccount = WhatsAppWabaAccount::where('waba_id', $wabaId)->first();
            
            if (!$wabaAccount) {
                return apiResponse(404, 'WABA account not found');
            }

            // Exchange for long-lived token
            $appId = config('services.meta.app_id');
            $appSecret = config('services.meta.app_secret');

            $longLivedTokenData = $this->exchangeForLongLivedToken($accessToken, $appId, $appSecret);
            if (!$longLivedTokenData['success']) {
                return apiResponse(400, $longLivedTokenData['message'], [
                    'error' => $longLivedTokenData['error']
                ]);
            }

            $longLivedToken = $longLivedTokenData['data']['access_token'];
            $expiresIn = $longLivedTokenData['data']['expires_in'] ?? 5184000;

            // Get phone numbers for the selected WABA
            $phoneResponse = Http::get("https://graph.facebook.com/v23.0/{$wabaId}/phone_numbers", [
                'access_token' => $longLivedToken
            ]);

            $phoneNumbers = [];
            $phoneData = [];
            if ($phoneResponse->successful()) {
                $phoneNumbers = $phoneResponse->json()['data'] ?? [];
                $phoneData = !empty($phoneNumbers) ? $phoneNumbers[0] : [];
            }

            $expiresAt = Carbon::now()->addSeconds($expiresIn);

            // Save credentials to integration table
            $credentials = [
                'access_token' => $longLivedToken,
                'token_expires_at' => $expiresAt->toISOString(),
                'token_expires_in' => $expiresIn,
                'facebook_user_id' => $userId,
                'app_id' => $appId,
                'app_secret' => $appSecret,
                'business_account_id' => $wabaId, // ✅ Use selected WABA ID
                'verified_name' => $wabaName ?? null,
                'quality_rating' => $phoneData['quality_rating'] ?? null,
                'webhook_verify_token' => $this->generateWebhookVerifyToken(),
                'status' => 'active',
                'last_token_refresh' => Carbon::now()->toISOString()
            ];

            foreach ($credentials as $key => $value) {
                if ($value !== null) {
                    Integration::setValue(Integration::PROVIDER_WHATSAPP, $key, $value);
                }
            }

            Integration::where('provider', Integration::PROVIDER_WHATSAPP)
                    ->where('key', 'access_token')
                    ->update(['connected_at' => now()]);

            // Set this WABA as selected
            $wabaAccount->setAsSelected();

            // Auto save phone numbers
            $phoneNumberResults = $this->autoSavePhoneNumbers($longLivedToken, $wabaId);

            // Auto create webhook
            $webhookResults = $this->autoCreateWebhook($longLivedToken, $appId, $wabaId);

            // Save to master companies table
            $currentUser = auth()->user();
            $identifier = $request->attributes->get('requestIdentifier');

            if ($currentUser && $wabaId) {
                $company = \App\Models\Company::where('identifier', $identifier)->first();
                
                if ($company) {
                    $company->update([
                        'whatsapp_business_id' => $wabaId
                    ]);
                    
                    Log::info('WhatsApp business ID saved to master database', [
                        'company_id' => $company->id,
                        'whatsapp_business_id' => $wabaId
                    ]);
                }
            }

            Log::info('WABA account selected and WhatsApp credentials saved successfully', [
                'waba_id' => $wabaId,
                'business_name' => $wabaAccount->business_name,
                'phone_numbers_saved' => $phoneNumberResults['count'] ?? 0,
                'webhook_created' => $webhookResults['success'] ?? false
            ]);

            return apiResponse(200, 'WABA account selected and WhatsApp connected successfully', [
                'selected_waba' => $wabaAccount,
                'credentials' => array_merge($credentials, [
                    'expires_in_days' => round($expiresIn / 86400, 2),
                    'token_type' => 'long_lived'
                ]),
                'phone_numbers' => $phoneNumberResults,
                'webhook' => $webhookResults
            ]);

        } catch (\Exception $e) {
            Log::error('Error selecting WABA account', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return apiResponse(500, 'Error selecting WABA account', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get stored WABA accounts
     */
    public function getStoredWabaAccounts()
    {
        try {
            $wabaAccounts = WhatsAppWabaAccount::orderBy('is_selected', 'desc')
                ->orderBy('verification_status', 'desc')
                ->orderBy('phone_count', 'desc')
                ->get();

            return apiResponse(200, 'Stored WABA accounts retrieved', [
                'waba_accounts' => $wabaAccounts,
                'total_count' => $wabaAccounts->count(),
                'selected_waba' => $wabaAccounts->where('is_selected', true)->first()
            ]);

        } catch (\Exception $e) {
            Log::error('Error getting stored WABA accounts', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Error getting stored WABA accounts', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Fetch templates from WhatsApp API for selected WABA
     */
    public function fetchTemplatesFromWhatsApp()
    {
        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            $selectedWaba = WhatsAppWabaAccount::getSelected();

            if (!$accessToken || !$selectedWaba) {
                return apiResponse(404, 'WhatsApp not configured or no WABA selected');
            }

            $wabaId = $selectedWaba->waba_id;

            $response = Http::withToken($accessToken)
                ->get("https://graph.facebook.com/v23.0/{$wabaId}/message_templates");

            if (!$response->successful()) {
                return apiResponse(400, 'Failed to fetch templates from WhatsApp', [
                    'error' => $response->json()
                ]);
            }

            $facebookTemplates = $response->json()['data'] ?? [];
            $syncedCount = 0;
            $updatedCount = 0;
            $deletedCount = 0;
            $hasUtilityTemplate = false; // Track if utility template exists

            // ✅ Extract template IDs from Facebook response
            $facebookTemplateIds = array_map(function($fbTemplate) {
                return $fbTemplate['id'];
            }, $facebookTemplates);

            // ✅ Get all local templates for this WABA
            $localTemplates = WhatsAppTemplate::where('business_account_id', $wabaId)->get();

            // ✅ Find and delete templates that no longer exist on Facebook
            foreach ($localTemplates as $localTemplate) {
                if (!in_array($localTemplate->template_id, $facebookTemplateIds)) {
                    Log::info('Deleting template that no longer exists on Facebook', [
                        'template_id' => $localTemplate->template_id,
                        'template_name' => $localTemplate->name,
                        'language' => $localTemplate->language,
                        'waba_id' => $wabaId
                    ]);

                    $localTemplate->delete();
                    $deletedCount++;
                }
            }

            // ✅ Sync/Update templates that exist on Facebook
            foreach ($facebookTemplates as $fbTemplate) {
                // Check if this is a utility template
                if (strtoupper($fbTemplate['category'] ?? '') === 'UTILITY') {
                    $hasUtilityTemplate = true;
                }

                $existingTemplate = WhatsAppTemplate::where('template_id', $fbTemplate['id'])->first();

                // Decode existing media (it's stored as JSON string in DB)
                $existingMedia = $existingTemplate
                    ? $this->ensureArray($existingTemplate->media_urls)
                    : [];

                // Extract without re-downloading if we already have local media/handle
                $extractedMedia = $this->extractMediaUrlsFromComponents(
                    $fbTemplate['components'] ?? [],
                    $existingMedia
                );

                // Prefer already cached local media/handle; only use new when we have nothing
                $mergedMedia = $this->mergeMediaUrlsPreferExisting($existingMedia, $extractedMedia);

                if ($existingTemplate) {
                    $existingTemplate->update([
                        'status' => $fbTemplate['status'],
                        'business_account_id' => $wabaId,
                        'rejection_reason' => $fbTemplate['rejected_reason'] ?? null,
                        'media_urls' => $mergedMedia,
                        'components' => $fbTemplate['components'] ?? []
                    ]);
                    $updatedCount++;
                } else {
                    WhatsAppTemplate::create([
                        'name' => $fbTemplate['name'],
                        'language' => $fbTemplate['language'],
                        'category' => $fbTemplate['category'],
                        'components' => $fbTemplate['components'] ?? [],
                        'status' => $fbTemplate['status'],
                        'template_id' => $fbTemplate['id'],
                        'business_account_id' => $wabaId,
                        'rejection_reason' => $fbTemplate['rejected_reason'] ?? null,
                        'media_urls' => $mergedMedia
                    ]);
                    $syncedCount++;
                }
            }

            Log::info('Templates synced from WhatsApp', [
                'waba_id' => $wabaId,
                'new_templates' => $syncedCount,
                'updated_templates' => $updatedCount,
                'deleted_templates' => $deletedCount,
                'total_facebook_templates' => count($facebookTemplates),
                'has_utility_template' => $hasUtilityTemplate
            ]);

            // ✅ NEW: Check if utility template exists, create if not
            $utilityTemplateResult = null;
            if (!$hasUtilityTemplate) {
                Log::info('No utility template found, creating default one', [
                    'waba_id' => $wabaId
                ]);

                try {
                    $templateName = 'system_update_' . time();
                    $templateData = [
                        'name' => $templateName,
                        'language' => 'en_US',
                        'category' => 'UTILITY',
                        'components' => [
                            [
                                'type' => 'HEADER',
                                'format' => 'TEXT',
                                'text' => 'System Update'
                            ],
                            [
                                'type' => 'BODY',
                                'text' => "Dear {{1}},\n\nThis message is to inform you about an update from {{2}}.\n\nYour account has been successfully configured to receive automated notifications via WhatsApp.\n\nThank you for using our services.",
                                'example' => [
                                    'body_text' => [['Customer', 'Support Team']]
                                ]
                            ],
                            [
                                'type' => 'FOOTER',
                                'text' => 'Automated Message'
                            ]
                        ]
                    ];

                    $createResponse = Http::withToken($accessToken)
                        ->post("https://graph.facebook.com/v23.0/{$wabaId}/message_templates", $templateData);

                    if ($createResponse->successful()) {
                        $responseData = $createResponse->json();
                        $templateId = $responseData['id'] ?? null;

                        // Save new template to database
                        $template = WhatsAppTemplate::create([
                            'template_id' => $templateId,
                            'name' => $templateName,
                            'language' => 'en_US',
                            'category' => 'UTILITY',
                            'status' => 'PENDING',
                            'components' => $templateData['components'],
                            'business_account_id' => $wabaId,
                        ]);

                        $syncedCount++; // Increment synced count

                        Log::info('Default utility template created successfully', [
                            'waba_id' => $wabaId,
                            'template_id' => $templateId,
                            'template_name' => $templateName,
                            'local_id' => $template->id
                        ]);

                        $utilityTemplateResult = [
                            'action' => 'created',
                            'template' => [
                                'id' => $template->id,
                                'template_id' => $templateId,
                                'name' => $templateName,
                                'status' => 'PENDING',
                                'category' => 'UTILITY'
                            ]
                        ];
                    } else {
                        $error = $createResponse->json();
                        Log::error('Failed to create utility template', [
                            'waba_id' => $wabaId,
                            'error' => $error
                        ]);

                        $utilityTemplateResult = [
                            'action' => 'create_failed',
                            'error' => $error
                        ];
                    }
                } catch (\Exception $e) {
                    Log::error('Error creating utility template', [
                        'waba_id' => $wabaId,
                        'error' => $e->getMessage()
                    ]);

                    $utilityTemplateResult = [
                        'action' => 'error',
                        'error' => $e->getMessage()
                    ];
                }
            } else {
                $utilityTemplateResult = [
                    'action' => 'existing',
                    'message' => 'Utility template already exists'
                ];
            }

            return apiResponse(200, 'Templates synced successfully', [
                'synced_count' => $syncedCount,
                'updated_count' => $updatedCount,
                'deleted_count' => $deletedCount,
                'total_facebook_templates' => count($facebookTemplates),
                'selected_waba' => $selectedWaba,
                'utility_template' => $utilityTemplateResult,
                'message' => $deletedCount > 0 
                    ? "Synced templates and removed {$deletedCount} deleted template(s) from Facebook"
                    : 'Templates synced successfully. Existing local media preserved.'
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching templates from WhatsApp', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Error fetching templates from WhatsApp', [
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * Safe decoder for DB JSON field that may be a string.
     */
    private function ensureArray($value): array
    {
        if (is_array($value)) return $value;
        if (is_string($value) && $value !== '') {
            $decoded = json_decode($value, true);
            return is_array($decoded) ? $decoded : [];
        }
        return [];
    }
    /**
     * Prefer existing local media/handle when merging.
     * Only adopt new if we had nothing stored for that format.
     */
    private function mergeMediaUrlsPreferExisting(array $existing, array $new): array
    {
        $formats = ['IMAGE', 'VIDEO', 'DOCUMENT', 'LOCATION'];
        $merged = $existing;

        foreach ($formats as $fmt) {
            $haveLocal = !empty($existing[$fmt]['url']) || !empty($existing[$fmt]['upload_handle']);

            if ($haveLocal) {
                // Keep existing local media/handle; optionally augment with facebook_url/filename
                if (!empty($new[$fmt])) {
                    $merged[$fmt] = array_filter(array_merge($new[$fmt], $existing[$fmt]));
                }
            } elseif (!empty($new[$fmt])) {
                $merged[$fmt] = $new[$fmt];
            }
        }

        return $merged;
    }
    /**
     * Merge newly extracted media with existing ones.
     * - Prefer new downloaded local url if present.
     * - Preserve existing when new is empty or download failed.
     */
    private function mergeMediaUrls(array $existing, array $new): array
    {
        // Formats we care about
        $formats = ['IMAGE', 'VIDEO', 'DOCUMENT', 'LOCATION'];

        $merged = $existing;

        foreach ($formats as $fmt) {
            if (!empty($new[$fmt])) {
                // If new has a local url or a facebook_url/handle, take it and overlay fields
                $merged[$fmt] = array_filter(array_merge(
                    $existing[$fmt] ?? [],
                    $new[$fmt]
                ));
            }
            // else keep existing (do not erase)
        }

        return $merged;
    }



    /**
     * Normalize header_handle to a flat list of strings.
     * - Accepts array of strings or a single string that may contain newlines.
     */
    private function normalizeHeaderHandles($raw): array
    {
        $out = [];

        $list = is_array($raw) ? $raw : [$raw];

        foreach ($list as $item) {
            if (!is_string($item)) continue;

            // Split by newlines if a single string contains multiple handles
            $parts = preg_split("/\\r\\n|\\r|\\n/", $item) ?: [];
            foreach ($parts as $p) {
                $p = trim($p);
                if ($p !== '') $out[] = $p;
            }
        }

        return $out;
    }

    private function isLikelyUrl(string $s): bool
    {
        return str_starts_with($s, 'http://') || str_starts_with($s, 'https://');
    }



    /**
     * Extract media with short-circuit: if existing has local url/handle, keep it and skip downloading.
     */
    private function extractMediaUrlsFromComponents(array $components, array $existingMedia = []): array
    {
        $mediaUrls = [];

        foreach ($components as $component) {
            if (($component['type'] ?? null) !== 'HEADER' || !isset($component['format'])) {
                continue;
            }

            $format = strtoupper($component['format']);
            if (!in_array($format, ['IMAGE', 'VIDEO', 'DOCUMENT', 'LOCATION', 'TEXT'])) {
                continue;
            }

            // If we already have local media or handle, keep it; no re-download
            if (!empty($existingMedia[$format]['url']) || !empty($existingMedia[$format]['upload_handle'])) {
                $mediaUrls[$format] = $existingMedia[$format];
                continue;
            }

            if ($format === 'LOCATION') {
                $loc = $component['example']['header_handle'][0] ?? null;
                if ($loc) {
                    $arr = is_object($loc) ? (array) $loc : (array) $loc;
                    $lat = $arr['latitude'] ?? $arr['lat'] ?? null;
                    $lng = $arr['longitude'] ?? $arr['lng'] ?? $arr['lon'] ?? null;
                    if ($lat !== null && $lng !== null) {
                        $mediaUrls['LOCATION'] = [
                            'latitude' => (float)$lat,
                            'longitude' => (float)$lng,
                            'name' => $arr['name'] ?? 'Location',
                            'address' => $arr['address'] ?? '',
                            'type' => 'location',
                            'source' => 'facebook_template'
                        ];
                    }
                }
                continue;
            }

            // Parse header_handle variants
            $raw = $component['example']['header_handle'] ?? [];
            $candidates = $this->normalizeHeaderHandles($raw);

            foreach ($candidates as $val) {
                if ($this->isLikelyUrl($val)) {
                    // Try to download once (only because we had none locally)
                    $localUrl = $this->downloadAndStoreMediaLocally($val, $format);
                    if ($localUrl) {
                        $mediaUrls[$format] = [
                            'url' => $localUrl,
                            'facebook_url' => $val,
                            'type' => strtolower($format),
                            'source' => 'facebook_downloaded'
                        ];
                        break;
                    } else {
                        // fallback to keep only the remote reference
                        $mediaUrls[$format] = [
                            'facebook_url' => $val,
                            'type' => strtolower($format),
                            'source' => 'facebook_url_only'
                        ];
                        // continue to next candidate to see if any other works
                    }
                } else {
                    // upload handle
                    $mediaUrls[$format] = [
                        'upload_handle' => $val,
                        'type' => strtolower($format),
                        'source' => 'facebook_handle'
                    ];
                    break;
                }
            }
        }

        return $mediaUrls;
    }

    /**
     * Download media from Facebook URL and store locally (robust).
     * Never throws; returns null on failure.
     */
    private function downloadAndStoreMediaLocally(string $facebookUrl, string $type): ?string
    {
        try {
            // Some CDN endpoints require a UA; follow redirects and use bigger timeout
            $response = Http::withHeaders([
                    'User-Agent' => 'MetaMediaFetcher/1.0',
                ])
                ->timeout(60)
                ->connectTimeout(20)
                ->retry(2, 1000)
                ->withOptions(['stream' => false, 'verify' => true])
                ->get($facebookUrl);

            if (!$response->successful()) {
                Log::warning('Failed to download media from Facebook', [
                    'url' => $facebookUrl,
                    'status' => $response->status()
                ]);
                return null;
            }

            $extension = $this->getExtensionFromMimeType($response->header('Content-Type'), strtoupper($type));
            $fileName = time() . '_' . uniqid() . '_facebook_media.' . $extension;
            $filePath = "whatsapp/templates/" . strtolower($type) . "/" . $fileName;

            Storage::disk('public')->put($filePath, $response->body());

            return Storage::disk('public')->url($filePath);
        } catch (\Throwable $e) {
            Log::error('Error downloading media from Facebook', [
                'url' => $facebookUrl,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    private function getExtensionFromMimeType(?string $mimeType, string $type): string
    {
        $mimeTypes = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/gif' => 'gif',
            'image/webp' => 'webp',
            'video/mp4' => 'mp4',
            'video/quicktime' => 'mov',
            'application/pdf' => 'pdf',
            'application/msword' => 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
        ];
        
        if ($mimeType && isset($mimeTypes[$mimeType])) {
            return $mimeTypes[$mimeType];
        }
        
        // Fallback based on type
        $fallbacks = [
            'IMAGE' => 'jpg',
            'VIDEO' => 'mp4', 
            'DOCUMENT' => 'pdf'
        ];
        
        return $fallbacks[$type] ?? 'bin';
    }

    /**
     * Extract filename from URL
     */
    private function extractFilenameFromUrl(string $url): string
    {
        $parsedUrl = parse_url($url);
        $path = $parsedUrl['path'] ?? '';
        $filename = basename($path);
        
        // If no clear filename, generate a default one
        if (empty($filename) || !str_contains($filename, '.')) {
            return 'document.pdf';
        }
        
        return $filename;
    }

    /**
     * Disconnect WhatsApp integration
     */
    public function disconnect()
    {
        try {
            Integration::where('provider', Integration::PROVIDER_WHATSAPP)->delete();

            return apiResponse(200, 'WhatsApp integration disconnected successfully');

        } catch (\Exception $e) {
            return apiResponse(500, 'Error disconnecting WhatsApp', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get Meta Business Status including account and verification status
     */
    public function getMetaBusinessStatus(Request $request)
    {

        $language = $request->get('lang', 'en');
    
        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');

            if (!$accessToken) {
                return apiResponse(404, 'WhatsApp access token not found', [
                    'account_status' => 'NOT_CONNECTED',
                    'business_verification_status' => 'NOT_CONNECTED'
                ]);
            }

            // ✅ Get the selected WABA account from database
            $selectedWaba = WhatsAppWabaAccount::where('is_selected', true)->first();

            if (!$selectedWaba) {
                return apiResponse(404, 'No WABA account selected', [
                    'account_status' => 'NO_WABA_SELECTED',
                    'business_verification_status' => 'NO_WABA_SELECTED',
                    'message' => 'Please select a WhatsApp Business Account to check status'
                ]);
            }

            $wabaId = $selectedWaba->waba_id;
            $businessId = $selectedWaba->business_id;

            

            // ✅ 1. Check WhatsApp Business Account status directly
            $whatsappAccountStatus = 'UNKNOWN';
            $whatsappAccountData = [];
            
            try {
                $whatsappResponse = Http::withToken($accessToken)
                    ->get("https://graph.facebook.com/v23.0/{$wabaId}", [
                        'fields' => 'id,name,currency,timezone_id,account_review_status,business_verification_status'
                    ]);

                if ($whatsappResponse->successful()) {
                    $whatsappAccountData = $whatsappResponse->json();
                    $whatsappAccountStatus = 'ACTIVE';
                    
                    // Check if account has any restrictions
                    $reviewStatus = $whatsappAccountData['account_review_status'] ?? 'APPROVED';
                    if ($reviewStatus !== 'APPROVED') {
                        $whatsappAccountStatus = 'UNDER_REVIEW';
                    }
                } else {
                    $error = $whatsappResponse->json();
                    Log::warning('Failed to get WABA status', [
                        'waba_id' => $wabaId,
                        'error' => $error
                    ]);
                    
                    // Check error type
                    if (isset($error['error']['code'])) {
                        switch ($error['error']['code']) {
                            case 190: // Invalid access token
                                $whatsappAccountStatus = 'TOKEN_EXPIRED';
                                break;
                            case 100: // Invalid parameter
                            case 803: // Some user in this action is restricted
                                $whatsappAccountStatus = 'RESTRICTED';
                                break;
                            default:
                                $whatsappAccountStatus = 'ERROR';
                        }
                    } else {
                        $whatsappAccountStatus = 'ERROR';
                    }
                }
            } catch (\Exception $e) {
                Log::error('Error checking WABA status', [
                    'waba_id' => $wabaId,
                    'error' => $e->getMessage()
                ]);
                $whatsappAccountStatus = 'ERROR';
            }

            // ✅ 2. Check Business Manager verification status
            $businessVerificationStatus = $selectedWaba->verification_status ?? 'unknown';
            $businessManagerData = [];

            try {
                $businessResponse = Http::withToken($accessToken)
                    ->get("https://graph.facebook.com/v23.0/{$businessId}", [
                        'fields' => 'id,name,verification_status,is_business_verified,business_verification_eligibility'
                    ]);

                if ($businessResponse->successful()) {
                    $businessManagerData = $businessResponse->json();
                    $businessVerificationStatus = $businessManagerData['verification_status'] ?? $businessVerificationStatus;
                    
                    // Update the stored verification status if different
                    if ($businessVerificationStatus !== $selectedWaba->verification_status) {
                        $selectedWaba->update(['verification_status' => $businessVerificationStatus]);
                    }
                } else {
                    Log::warning('Failed to get business manager status', [
                        'business_id' => $businessId,
                        'error' => $businessResponse->json()
                    ]);
                }
            } catch (\Exception $e) {
                Log::error('Error checking business manager status', [
                    'business_id' => $businessId,
                    'error' => $e->getMessage()
                ]);
            }

            // ✅ 3. Check phone numbers status for additional context
            // $phoneNumbersStatus = [];
            // try {
            //     $phoneResponse = Http::withToken($accessToken)
            //         ->get("https://graph.facebook.com/v23.0/{$wabaId}/phone_numbers", [
            //             'fields' => 'id,verified_name,display_phone_number,quality_rating,code_verification_status'
            //         ]);

            //     if ($phoneResponse->successful()) {
            //         $phoneNumbers = $phoneResponse->json()['data'] ?? [];
            //         $phoneNumbersStatus = [
            //             'total_count' => count($phoneNumbers),
            //             'verified_count' => count(array_filter($phoneNumbers, fn($phone) => ($phone['code_verification_status'] ?? '') === 'VERIFIED')),
            //             'active_phone_numbers' => $phoneNumbers
            //         ];
            //     }
            // } catch (\Exception $e) {
            //     Log::info('Could not fetch phone numbers status', [
            //         'waba_id' => $wabaId,
            //         'error' => $e->getMessage()
            //     ]);
            // }

            // ✅ 4. Determine overall account health
           // $accountHealth = $this->determineAccountHealth($whatsappAccountStatus, $businessVerificationStatus, $phoneNumbersStatus);

           // === NEW: Last 7 days WABA stats (template messages only) ===
            $last7Start = Carbon::now('UTC')->subDays(6)->toDateString(); // inclusive
            $last7End   = Carbon::now('UTC')->toDateString();
            $last7Totals = ['sent' => 0, 'delivered' => 0];

            try {
                $last7Totals = $this->getLast7DaysWabaTemplateTotals($accessToken, $wabaId, $last7Start, $last7End);
            } catch (\Throwable $t) {
                Log::warning('Failed to compute last 7 days WABA totals', [
                    'waba_id' => $wabaId,
                    'error' => $t->getMessage()
                ]);
            }

            Log::info('Meta Business Status check completed', [
                'waba_id' => $wabaId,
                'business_name' => $selectedWaba->business_name,
                'account_status' => $whatsappAccountStatus,
                'business_verification' => $businessVerificationStatus,
                //'account_health' => $accountHealth
            ]);

            return apiResponse(200, 'Meta business status retrieved successfully', [
                'account_status' => $whatsappAccountStatus,
                'business_verification_status' => $businessVerificationStatus,
               // 'account_health' => $accountHealth,
                'selected_waba' => [
                    'waba_id' => $selectedWaba->waba_id,
                    'business_id' => $selectedWaba->business_id,
                    'business_name' => DynamicTranslator::auto_translate($selectedWaba->business_name, $language),
                    'waba_name' =>$selectedWaba->waba_name,
                    'verification_status' => $businessVerificationStatus,
                    'ownership_type' => $selectedWaba->ownership_type,
                    'phone_count' => $selectedWaba->phone_count
                ],
                'whatsapp_account_data' => $whatsappAccountData,
                'business_manager_data' => $businessManagerData,
               // 'phone_numbers_status' => $phoneNumbersStatus,
                'messages_sent_last_7_days' => $last7Totals['sent'],
                'messages_delivered_last_7_days' => $last7Totals['delivered'],
                'last_checked' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Error in getMetaBusinessStatus', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return apiResponse(500, 'Error fetching meta business status', [
                'account_status' => 'ERROR',
                'business_verification_status' => 'ERROR',
                'error' => $e->getMessage()
            ]);
        }
    }
    // Get all template IDs for a WABA (paginated)
    private function getAllTemplateIdsForWaba(string $accessToken, string $wabaId): array
    {
        $ids = [];
        $url = "https://graph.facebook.com/v23.0/{$wabaId}/message_templates";
        $params = ['limit' => 200, 'fields' => 'id'];

        $resp = Http::withToken($accessToken)->get($url, $params);
        while ($resp->successful()) {
            $json = $resp->json();
            foreach (($json['data'] ?? []) as $t) {
                if (!empty($t['id'])) $ids[] = $t['id'];
            }
            $next = $json['paging']['next'] ?? null;
            if (!$next) break;
            $resp = Http::withToken($accessToken)->get($next);
        }

        return array_values(array_unique($ids));
    }

    // Fetch DAILY template analytics for a chunk of template IDs and sum SENT/DELIVERED within date range
    private function fetchAndSumTemplateAnalytics(string $accessToken, string $wabaId, array $templateIds, string $startDate, string $endDate): array
    {
        $totals = ['sent' => 0, 'delivered' => 0];

        if (empty($templateIds)) return $totals;

        $url = "https://graph.facebook.com/v23.0/{$wabaId}/template_analytics";
        $query = [
            'start' => $startDate,
            'end' => $endDate,
            'granularity' => 'DAILY',
            'template_ids' => implode(',', $templateIds),
            'metric_types' => 'SENT,DELIVERED',
            'limit' => 200
        ];

        $resp = Http::withToken($accessToken)->get($url, $query);
        if (!$resp->successful()) {
            throw new \RuntimeException('template_analytics fetch failed: ' . $resp->body());
        }

        $json = $resp->json();
        $totals = $this->sumPointsFromAnalyticsJson($json, $totals);

        // paginate analytics if needed
        $next = $json['paging']['next'] ?? null;
        while ($next) {
            $r = Http::withToken($accessToken)->get($next);
            if (!$r->successful()) break;
            $j = $r->json();
            $totals = $this->sumPointsFromAnalyticsJson($j, $totals);
            $next = $j['paging']['next'] ?? null;
        }

        return $totals;
    }

    // Sum points helper
    private function sumPointsFromAnalyticsJson(array $json, array $totals): array
    {
        foreach (($json['data'] ?? []) as $item) {
            foreach (($item['data_points'] ?? []) as $p) {
                $totals['sent'] += (int)($p['sent'] ?? 0);
                $totals['delivered'] += (int)($p['delivered'] ?? 0);
            }
        }
        return $totals;
    }

    private function getLast7DaysWabaTemplateTotals(string $accessToken, string $wabaId, string $startDate, string $endDate): array
    {
        // Use the same WABA ID source as WhatsAppTemplateController
        $wabaForAnalytics = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id') ?: $wabaId;

        // 1) Collect template IDs from DB for this WABA
        $templateIds = WhatsAppTemplate::query()
            ->where('business_account_id', $wabaForAnalytics)
            ->whereNotNull('template_id')
            ->pluck('template_id')
            ->toArray();

        if (empty($templateIds)) {
            Log::info('No local template IDs for WABA; totals will be 0', ['waba_id' => $wabaForAnalytics]);
            return ['sent' => 0, 'delivered' => 0];
        }

        $totals = ['sent' => 0, 'delivered' => 0];

        foreach ($templateIds as $templateId) {
            $one = $this->sumSingleTemplateDailyTotals($accessToken, $wabaForAnalytics, $templateId, $startDate, $endDate);
            $totals['sent']      += $one['sent'];
            $totals['delivered'] += $one['delivered'];
        }

        Log::info('Last 7 days WABA totals (per-template sum)', [
            'waba_id' => $wabaForAnalytics,
            'start' => $startDate,
            'end' => $endDate,
            'template_count' => count($templateIds),
            'sent' => $totals['sent'],
            'delivered' => $totals['delivered'],
        ]);

        return $totals;
    }
    /**
     * Fetch DAILY analytics for a single template_id and sum SENT/DELIVERED within range.
     * Mirrors the logic used in WhatsAppTemplateController.
     */
    private function sumSingleTemplateDailyTotals(string $accessToken, string $wabaId, string $templateId, string $startDate, string $endDate): array
    {
        $url = "https://graph.facebook.com/v23.0/{$wabaId}/template_analytics";
        $query = [
            'start' => $startDate,
            'end' => $endDate,
            'granularity' => 'DAILY',
            'template_ids' => $templateId,
            'metric_types' => 'SENT,DELIVERED',
            'limit' => 200,
        ];

        $sent = 0;
        $delivered = 0;

        $resp = Http::withToken($accessToken)->get($url, $query);
        if (!$resp->successful()) {
            Log::warning('Single-template analytics fetch failed', [
                'template_id' => $templateId,
                'status' => $resp->status(),
                'body' => $resp->body()
            ]);
            return ['sent' => 0, 'delivered' => 0];
        }

        $json = $resp->json();
        $this->accumulateDailyPoints($json, $sent, $delivered);

        // paginate
        $next = $json['paging']['next'] ?? null;
        while ($next) {
            $r = Http::withToken($accessToken)->get($next);
            if (!$r->successful()) break;
            $j = $r->json();
            $this->accumulateDailyPoints($j, $sent, $delivered);
            $next = $j['paging']['next'] ?? null;
        }

        return ['sent' => $sent, 'delivered' => $delivered];
    }

    private function accumulateDailyPoints(array $json, int &$sent, int &$delivered): void
    {
        foreach (($json['data'] ?? []) as $item) {
            foreach (($item['data_points'] ?? []) as $p) {
                $sent      += (int)($p['sent'] ?? 0);
                $delivered += (int)($p['delivered'] ?? 0);
            }
        }
    }
    private function fetchAllTemplateAnalyticsPointsForWaba(string $url, array $query, string $accessToken): array
    {
        $points = [];

        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . $accessToken,
        ])->get($url, $query);

        if (!$response->successful()) {
            throw new \RuntimeException('Failed to fetch analytics from Facebook API: ' . $response->body());
        }

        $json = $response->json();
        $points = array_merge($points, $this->extractDataPointsForWaba($json));

        $next = $json['paging']['next'] ?? null;
        while ($next) {
            $resp = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get($next);

            if (!$resp->successful()) {
                throw new \RuntimeException('Failed to fetch analytics (next page): ' . $resp->body());
            }

            $j = $resp->json();
            $points = array_merge($points, $this->extractDataPointsForWaba($j));
            $next = $j['paging']['next'] ?? null;
        }

        return $points;
    }

    private function extractDataPointsForWaba(array $json): array
    {
        $out = [];
        if (isset($json['data']) && is_array($json['data'])) {
            foreach ($json['data'] as $item) {
                if (isset($item['data_points']) && is_array($item['data_points'])) {
                    foreach ($item['data_points'] as $p) {
                        $out[] = [
                            'template_id' => $p['template_id'] ?? ($item['template_id'] ?? null),
                            'start' => $p['start'] ?? null,
                            'end' => $p['end'] ?? null,
                            'sent' => (int)($p['sent'] ?? 0),
                            'delivered' => (int)($p['delivered'] ?? 0),
                        ];
                    }
                }
            }
        }
        return $out;
    }

    private function sumWabaDailyPoints(array $json, array $totals): array
    {
        foreach (($json['data'] ?? []) as $item) {
            foreach (($item['data_points'] ?? []) as $p) {
                // Sum across all templates in WABA
                $totals['sent']      += (int)($p['sent'] ?? 0);
                $totals['delivered'] += (int)($p['delivered'] ?? 0);
            }
        }
        return $totals;
    }

    /**
     * Determine overall account health based on various status indicators
     */
    private function determineAccountHealth(string $accountStatus, string $verificationStatus, array $phoneStatus): string
    {
        // Critical issues
        if (in_array($accountStatus, ['TOKEN_EXPIRED', 'RESTRICTED', 'ERROR'])) {
            return 'CRITICAL';
        }

        // Warning conditions
        if ($accountStatus === 'UNDER_REVIEW' || $verificationStatus === 'pending') {
            return 'WARNING';
        }

        // Check phone number health
        $totalPhones = $phoneStatus['total_count'] ?? 0;
        $verifiedPhones = $phoneStatus['verified_count'] ?? 0;

        if ($totalPhones === 0) {
            return 'WARNING'; // No phone numbers
        }

        if ($verifiedPhones === 0) {
            return 'WARNING'; // No verified phone numbers
        }

        // All good conditions
        if ($accountStatus === 'ACTIVE' && 
            in_array($verificationStatus, ['verified', 'approved']) && 
            $verifiedPhones > 0) {
            return 'HEALTHY';
        }

        return 'FAIR';
    }
    /**
     * Generate webhook verify token
     */
    private function generateWebhookVerifyToken(): string
    {
        return 'GHJSHUECCN13534FHCLDCfhsy';
        //return 'wh_' . bin2hex(random_bytes(16));
    }
}