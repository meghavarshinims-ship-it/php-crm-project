<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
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
           

            // Get App details first to get app_id and app_secret
            $appDetails = $this->getAppDetails($shortLivedToken);
            
            if (!$appDetails['success']) {
                return apiResponse(400, $appDetails['message'], [
                    'error' => $appDetails['error']
                ]);
            }

            $appData = $appDetails['data'];
            $appId = $appData['app_id'];
            $appSecret = $appData['app_secret'];

            
            $appSecret = config('services.meta.app_secret');
           

            // Exchange short-lived token for long-lived token
            $longLivedTokenData = $this->exchangeForLongLivedToken($shortLivedToken, $appId, $appSecret);
            if (!$longLivedTokenData['success']) {
                return apiResponse(400, $longLivedTokenData['message'], [
                    'error' => $longLivedTokenData['error']
                ]);
            }

            $longLivedToken = $longLivedTokenData['data']['access_token'];
            $expiresIn = $longLivedTokenData['data']['expires_in'] ?? 5184000; // Default 60 days

            // Get WhatsApp Business details using long-lived token
            $businessDetails = $this->getWhatsAppBusinessDetails($longLivedToken);
            
            if (!$businessDetails['success']) {
                return apiResponse(400, $businessDetails['message'], [
                    'error' => $businessDetails['error']
                ]);
            }

            $data = $businessDetails['data'];

            // Calculate expiration date
            $expiresAt = Carbon::now()->addSeconds($expiresIn);

            // Save all WhatsApp credentials using key-value pairs
            $credentials = [
                'access_token' => $longLivedToken,
                'refresh_token' => $longLivedTokenData['data']['refresh_token'] ?? null,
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

            // Save each credential as key-value pair
            foreach ($credentials as $key => $value) {
                if ($value !== null) {
                    Integration::setValue(Integration::PROVIDER_WHATSAPP, $key, $value);
                }
            }

            // Update connected_at timestamp
            Integration::where('provider', Integration::PROVIDER_WHATSAPP)
                      ->where('key', 'access_token')
                      ->update(['connected_at' => now()]);

            Log::info('WhatsApp credentials saved successfully with long-lived token', [
                'app_id' => $appId,
                'business_account_id' => $data['business_account_id'] ?? null,
                'phone_number_id' => $data['phone_number_id'] ?? null,
                'token_expires_at' => $expiresAt->toISOString(),
                'expires_in_days' => round($expiresIn / 86400, 2)
            ]);

            return apiResponse(200, 'WhatsApp credentials saved successfully with long-lived token', [
                'credentials' => array_merge($credentials, [
                    'expires_in_days' => round($expiresIn / 86400, 2),
                    'token_type' => 'long_lived'
                ])
            ]);

        } catch (\Exception $e) {
            Log::error('Error saving WhatsApp credentials', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return apiResponse(500, 'An error occurred while saving credentials', [
                'error' => $e->getMessage()
            ]);
        }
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
                $data = $response->json();
                
                Log::info('Successfully exchanged for long-lived token', [
                    'expires_in' => $data['expires_in'] ?? null,
                    'token_type' => $data['token_type'] ?? null
                ]);

                return [
                    'success' => true,
                    'data' => $data
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Failed to exchange for long-lived token',
                    'error' => $response->json()
                ];
            }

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
     * Get Facebook App details including App Secret
     */
    private function getAppDetails(string $accessToken): array
    {
        try {
            // First get the app ID from the access token
            $tokenInfoResponse = Http::get('https://graph.facebook.com/v23.0/me', [
                'access_token' => $accessToken,
                'fields' => 'id'
            ]);

            if (!$tokenInfoResponse->successful()) {
                return [
                    'success' => false,
                    'message' => 'Failed to get token information',
                    'error' => $tokenInfoResponse->json()
                ];
            }

            // Get app ID by inspecting the access token
            $debugTokenResponse = Http::get('https://graph.facebook.com/v23.0/debug_token', [
                'input_token' => $accessToken,
                'access_token' => $accessToken
            ]);

            if (!$debugTokenResponse->successful()) {
                return [
                    'success' => false,
                    'message' => 'Failed to debug access token',
                    'error' => $debugTokenResponse->json()
                ];
            }

            $debugData = $debugTokenResponse->json()['data'] ?? [];
            $appId = $debugData['app_id'] ?? null;

            if (!$appId) {
                return [
                    'success' => false,
                    'message' => 'Could not extract app ID from token',
                    'error' => 'No app_id found in token debug'
                ];
            }

            // Get app details including secret (requires app access token or admin privileges)
            $appResponse = Http::get("https://graph.facebook.com/v23.0/{$appId}", [
                'access_token' => $accessToken,
                'fields' => 'id,app_secret,name,namespace'
            ]);

            if ($appResponse->successful()) {
                $appInfo = $appResponse->json();
                return [
                    'success' => true,
                    'data' => [
                        'app_id' => $appId,
                        'app_secret' => $appInfo['app_secret'] ?? null,
                        'app_name' => $appInfo['name'] ?? null
                    ]
                ];
            } else {
                // If we can't get app secret directly, we'll generate a derived one
                // Note: This is not the real app secret, but a derived value for webhook verification
                return [
                    'success' => true,
                    'data' => [
                        'app_id' => $appId,
                        'app_secret' => $this->generateDerivedAppSecret($appId, $accessToken),
                        'app_name' => null
                    ]
                ];
            }

        } catch (\Exception $e) {
            Log::error('Error getting app details', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while getting app details',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Generate a derived app secret when the real one is not accessible
     * This is for webhook verification purposes
     */
    private function generateDerivedAppSecret(string $appId, string $accessToken): string
    {
        // Create a derived secret based on app ID and access token
        // This is not the real Facebook app secret, but can be used for internal purposes
        return hash('sha256', $appId . '|' . substr($accessToken, 0, 20));
    }

    /**
     * Alternative method: Get App Secret from System Configuration
     * If you have the app secret stored in your system configuration
     */
    private function getAppSecretFromConfig(string $appId): ?string
    {
        // You could store app secrets in a configuration table
        // This would require manual entry or initial setup
        
        $appConfigs = [
            // You can add known app IDs and their secrets here
            // 'your_app_id_here' => 'your_app_secret_here'
        ];

        return $appConfigs[$appId] ?? null;
    }

    /**
     * Get WhatsApp Business details from Facebook API
     */
    private function getWhatsAppBusinessDetails(string $accessToken): array
    {
        try {
            // Get business accounts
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
                    'message' => 'No business accounts found for this Facebook account',
                    'error' => 'No businesses found'
                ];
            }

            $businessId = $businesses[0]['id'];

            // Get WhatsApp Business Accounts
            $whatsappResponse = Http::get("https://graph.facebook.com/v23.0/{$businessId}/owned_whatsapp_business_accounts", [
                'access_token' => $accessToken
            ]);

            if (!$whatsappResponse->successful()) {
                /*return [
                    'success' => false,
                    'message' => 'Failed to get WhatsApp business accounts',
                    'error' => $whatsappResponse->json()
                ];*/
                //hack for test account
                $whatsappResponse = Http::get("https://graph.facebook.com/v23.0/me/businesses", [
                    'access_token' => $accessToken
                ]);
            
            }

            $whatsappAccounts = $whatsappResponse->json()['data'] ?? [];
            
            if (empty($whatsappAccounts)) {
                return [
                    'success' => false,
                    'message' => 'No WhatsApp Business accounts found',
                    'error' => 'No WhatsApp accounts found'
                ];
            }

            $whatsappBusinessAccountId = $whatsappAccounts[0]['id'];

            // Get phone numbers
            $phoneResponse = Http::get("https://graph.facebook.com/v23.0/{$whatsappBusinessAccountId}/phone_numbers", [
                'access_token' => $accessToken
            ]);

            if (!$phoneResponse->successful()) {
                return [
                    'success' => false,
                    'message' => 'Failed to get phone numbers',
                    'error' => $phoneResponse->json()
                ];
            }

            $phoneNumbers = $phoneResponse->json()['data'] ?? [];
            $phoneData = !empty($phoneNumbers) ? $phoneNumbers[0] : null;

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
    public function getMetaBusinessStatus()
    {
        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
    
            if (!$accessToken) {
                return apiResponse(404, 'WhatsApp access token not found', [
                    'account_status' => null,
                    'business_verification_status' => null
                ]);
            }
    
            // First, get the Business Manager ID from the user's businesses
            $businessResponse = Http::get('https://graph.facebook.com/v23.0/me/businesses', [
                'access_token' => $accessToken,
                'fields' => 'id,name,verification_status'
            ]);
    
            if (!$businessResponse->successful()) {
                return apiResponse(400, 'Failed to get business information', [
                    'error' => $businessResponse->json()
                ]);
            }
    
            $businesses = $businessResponse->json()['data'] ?? [];
            
            if (empty($businesses)) {
                return apiResponse(404, 'No business found', [
                    'account_status' => 'NOT_FOUND',
                    'business_verification_status' => 'NOT_FOUND'
                ]);
            }
    
            // Get the first business (you can modify this logic if you have multiple businesses)
            $business = $businesses[0];
            $businessManagerId = $business['id'];
            $businessVerification = $business['verification_status'] ?? null;
    
            // Now get the account status using the Business Manager ID
            $accountResponse = Http::get("https://graph.facebook.com/v23.0/{$businessManagerId}", [
                'fields' => 'block_offline_analytics,country,created_by,created_time,extended_updated_time,id,link,name,payment_account_id,primary_page,profile_picture_uri,timezone_id,two_factor_type,updated_by,updated_time,verification_status',
                'access_token' => $accessToken
            ]);
    
            $accountData = $accountResponse->json();
    
            // For WhatsApp Business Account status, we need to check a different way
            $whatsappBusinessAccountId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
            $whatsappAccountStatus = 'UNKNOWN';
    
            if ($whatsappBusinessAccountId) {
                $whatsappResponse = Http::get("https://graph.facebook.com/v23.0/{$whatsappBusinessAccountId}", [
                    'fields' => 'id,name,currency,timezone_id',
                    'access_token' => $accessToken
                ]);
    
                if ($whatsappResponse->successful()) {
                    $whatsappAccountStatus = 'APPROVED'; // If we can query it successfully, it's approved
                } else {
                    $whatsappAccountStatus = 'PENDING'; // If we can't query it, it might be pending
                }
            }
    
            return apiResponse(200, 'Meta business status fetched', [
                'account_status' => $whatsappAccountStatus,
                'business_verification_status' => $businessVerification,
                'business_manager_data' => $accountData,
                'debug_info' => [
                    'business_manager_id' => $businessManagerId,
                    'whatsapp_business_account_id' => $whatsappBusinessAccountId
                ]
            ]);
    
        } catch (\Exception $e) {
            return apiResponse(500, 'Error fetching meta business status', [
                'error' => $e->getMessage()
            ]);
        }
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