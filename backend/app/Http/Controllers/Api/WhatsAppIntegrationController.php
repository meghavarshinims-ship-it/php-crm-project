<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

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

            $accessToken = $request->access_token;
            $userId = $request->user_id;
            $userName = $request->user_name;

            // Get App details (including app secret)
            $appDetails = $this->getAppDetails($accessToken);
            if (!$appDetails['success']) {
                return apiResponse(400, $appDetails['message'], [
                    'error' => $appDetails['error']
                ]);
            }

            // Get WhatsApp Business details using access token
            $businessDetails = $this->getWhatsAppBusinessDetails($accessToken);
            
            if (!$businessDetails['success']) {
                return apiResponse(400, $businessDetails['message'], [
                    'error' => $businessDetails['error']
                ]);
            }

            $data = $businessDetails['data'];
            $appData = $appDetails['data'];

            // Save all WhatsApp credentials using key-value pairs
            $credentials = [
                'access_token' => $accessToken,
                'facebook_user_id' => $userId,
                'app_id' => $appData['app_id'] ?? null,
                'app_secret' => $appData['app_secret'] ?? null,
                'business_account_id' => $data['business_account_id'] ?? null,
                //'phone_number_id' => $data['phone_number_id'] ?? null,
                //'display_phone_number' => $data['display_phone_number'] ?? null,
                'verified_name' => $data['verified_name'] ?? null,
                'quality_rating' => $data['quality_rating'] ?? null,
                'webhook_verify_token' => $this->generateWebhookVerifyToken(),
                'status' => 'active'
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

            Log::info('WhatsApp credentials saved successfully', [
                'app_id' => $appData['app_id'] ?? null,
                'business_account_id' => $data['business_account_id'] ?? null,
                'phone_number_id' => $data['phone_number_id'] ?? null
            ]);

            return apiResponse(200, 'WhatsApp credentials saved successfully', [
                'credentials' => $credentials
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
                return [
                    'success' => false,
                    'message' => 'Failed to get WhatsApp business accounts',
                    'error' => $whatsappResponse->json()
                ];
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
     * Generate webhook verify token
     */
    private function generateWebhookVerifyToken(): string
    {
        return 'GHJSHUECCN13534FHCLDCfhsy';
        //return 'wh_' . bin2hex(random_bytes(16));
    }
}