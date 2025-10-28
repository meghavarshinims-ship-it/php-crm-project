<?php
namespace App\Services;

use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TokenService
{
    /**
     * Get access token for a provider - FIXED VERSION
     */
    public function getAccessToken($userId, $provider)
    {
        try {
            Log::info('Fetching access token', [
                'user_id' => $userId,
                'provider' => $provider
            ]);

            if ($provider === Integration::PROVIDER_GMAIL) {
                return $this->getGmailAccessToken($userId);
            } elseif ($provider === Integration::PROVIDER_OUTLOOK) {
                return $this->getOutlookAccessToken($userId);
            }

            return null;

        } catch (\Exception $e) {
            Log::error('Error fetching access token', [
                'user_id' => $userId,
                'provider' => $provider,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Get Gmail access token
     */
    private function getGmailAccessToken($userId)
    {
        $integration = Integration::on('tenant')
            ->where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', 'access_token')
            ->where('master_id', $userId)
            ->first();

        Log::info('Gmail integration result', [
            'exists' => !is_null($integration),
            'integration' => $integration ? $integration->toArray() : 'null'
        ]);

        return $integration ? $integration->value : null;
    }

    /**
     * Get Outlook access token
     */
    private function getOutlookAccessToken($userId)
    {
        $integration = Integration::on('tenant')
            ->where('provider', Integration::PROVIDER_OUTLOOK)
            ->where('key', 'config')
            ->where('master_id', $userId)
            ->first();

        if (!$integration) {
            Log::warning('Outlook integration not found', ['user_id' => $userId]);
            return null;
        }

        $config = json_decode($integration->value, true);
        $accessToken = $config['access_token'] ?? null;

        Log::info('Outlook integration result', [
            'exists' => !is_null($integration),
            'has_access_token' => !is_null($accessToken),
            'integration_id' => $integration->id
        ]);

        return $accessToken;
    }

    /**
     * Get refresh token for a provider
     */
    public function getRefreshToken($userId, $provider)
    {
        try {
            if ($provider === Integration::PROVIDER_GMAIL) {
                return $this->getGmailRefreshToken($userId);
            } elseif ($provider === Integration::PROVIDER_OUTLOOK) {
                return $this->getOutlookRefreshToken($userId);
            }

            return null;

        } catch (\Exception $e) {
            Log::error('Error fetching refresh token', [
                'user_id' => $userId,
                'provider' => $provider,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Get Gmail refresh token
     */
    private function getGmailRefreshToken($userId)
    {
        $integration = Integration::on('tenant')
            ->where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', 'refresh_token')
            ->where('master_id', $userId)
            ->first();

        return $integration ? $integration->value : null;
    }

    /**
     * Get Outlook refresh token
     */
    private function getOutlookRefreshToken($userId)
    {
        $integration = Integration::on('tenant')
            ->where('provider', Integration::PROVIDER_OUTLOOK)
            ->where('key', 'config')
            ->where('master_id', $userId)
            ->first();

        if (!$integration) {
            return null;
        }

        $config = json_decode($integration->value, true);
        return $config['refresh_token'] ?? null;
    }

    /**
     * Update access token
     */
    public function updateAccessToken($userId, $provider, $accessToken, $expiresIn = null)
    {
        try {
            if ($provider === Integration::PROVIDER_GMAIL) {
                $this->updateGmailAccessToken($userId, $accessToken, $expiresIn);
            } elseif ($provider === Integration::PROVIDER_OUTLOOK) {
                $this->updateOutlookAccessToken($userId, $accessToken, $expiresIn);
            }

        } catch (\Exception $e) {
            Log::error('Error updating access token', [
                'user_id' => $userId,
                'provider' => $provider,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Update Gmail access token
     */
    private function updateGmailAccessToken($userId, $accessToken, $expiresIn = null)
    {
        Integration::on('tenant')->updateOrCreate(
            [
                'provider' => Integration::PROVIDER_GMAIL,
                'key' => 'access_token',
                'master_id' => $userId,
            ],
            [
                'value' => $accessToken,
                'expires_at' => $expiresIn ? now()->addSeconds($expiresIn) : null,
            ]
        );

        Log::info('Gmail access token updated', ['user_id' => $userId]);
    }

    /**
     * Update Outlook access token
     */
    private function updateOutlookAccessToken($userId, $accessToken, $expiresIn = null)
    {
        $integration = Integration::on('tenant')
            ->where('provider', Integration::PROVIDER_OUTLOOK)
            ->where('key', 'config')
            ->where('master_id', $userId)
            ->first();

        if ($integration) {
            $config = json_decode($integration->value, true);
            $config['access_token'] = $accessToken;
            
            if ($expiresIn) {
                $config['expires_at'] = now()->addSeconds($expiresIn)->timestamp;
            }

            $integration->update(['value' => json_encode($config)]);
            Log::info('Outlook access token updated in config', ['user_id' => $userId]);
        } else {
            Log::warning('Outlook integration not found for update', ['user_id' => $userId]);
        }
    }

    /**
     * Refresh Gmail access token
     */
    public function refreshGmailToken($userId)
    {
        try {
            $refreshToken = $this->getGmailRefreshToken($userId);
            
            if (!$refreshToken) {
                Log::error('No refresh token found for Gmail', ['user_id' => $userId]);
                return null;
            }

            $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'client_id' => config('services.google_email.client_id'),
                'client_secret' => config('services.google_email.client_secret'),
                'refresh_token' => $refreshToken,
                'grant_type' => 'refresh_token',
            ]);

            if ($response->successful()) {
                $data = $response->json();
                
                $this->updateGmailAccessToken(
                    $userId, 
                    $data['access_token'],
                    $data['expires_in'] ?? 3600
                );

                Log::info('Gmail access token refreshed successfully', ['user_id' => $userId]);
                return $data['access_token'];
            } else {
                Log::error('Failed to refresh Gmail token', [
                    'user_id' => $userId,
                    'response' => $response->json()
                ]);
                return null;
            }
        } catch (\Exception $e) {
            Log::error('Error refreshing Gmail token', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Refresh Outlook access token
     */
    public function refreshOutlookToken($userId)
    {
        try {
            $refreshToken = $this->getOutlookRefreshToken($userId);
            
            if (!$refreshToken) {
                Log::error('No refresh token found for Outlook', ['user_id' => $userId]);
                return null;
            }

            $response = Http::asForm()->post('https://login.microsoftonline.com/common/oauth2/v2.0/token', [
                'client_id' => config('services.microsoft.client_id'),
                'client_secret' => config('services.microsoft.client_secret'),
                'refresh_token' => $refreshToken,
                'grant_type' => 'refresh_token',
                'scope' => 'https://graph.microsoft.com/Mail.ReadWrite https://graph.microsoft.com/Mail.Send offline_access'
            ]);

            if ($response->successful()) {
                $data = $response->json();
                
                // Update the config with new tokens
                $integration = Integration::on('tenant')
                    ->where('provider', Integration::PROVIDER_OUTLOOK)
                    ->where('key', 'config')
                    ->where('master_id', $userId)
                    ->first();

                if ($integration) {
                    $config = json_decode($integration->value, true);
                    $config['access_token'] = $data['access_token'];
                    $config['refresh_token'] = $data['refresh_token'] ?? $refreshToken; // Use new refresh token if provided
                    $config['expires_at'] = now()->addSeconds($data['expires_in'] ?? 3600)->timestamp;
                    
                    $integration->update(['value' => json_encode($config)]);
                    
                    Log::info('Outlook access token refreshed successfully', ['user_id' => $userId]);
                    return $data['access_token'];
                } else {
                    Log::error('Outlook integration not found during refresh', ['user_id' => $userId]);
                    return null;
                }
            } else {
                Log::error('Failed to refresh Outlook token', [
                    'user_id' => $userId,
                    'response' => $response->json()
                ]);
                return null;
            }
        } catch (\Exception $e) {
            Log::error('Error refreshing Outlook token', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Get valid access token with automatic refresh
     */
    public function getValidAccessToken($userId, $provider)
    {
        $accessToken = $this->getAccessToken($userId, $provider);
        
        if (!$accessToken) {
            Log::warning('No access token found, attempting refresh', [
                'user_id' => $userId,
                'provider' => $provider
            ]);
            
            if ($provider === Integration::PROVIDER_GMAIL) {
                return $this->refreshGmailToken($userId);
            } elseif ($provider === Integration::PROVIDER_OUTLOOK) {
                return $this->refreshOutlookToken($userId);
            }
        }

        // For now, always try to refresh to ensure we have a valid token
        // In production, you should check expiration first
        if ($provider === Integration::PROVIDER_GMAIL) {
            $refreshedToken = $this->refreshGmailToken($userId);
            return $refreshedToken ?? $accessToken;
        } elseif ($provider === Integration::PROVIDER_OUTLOOK) {
            $refreshedToken = $this->refreshOutlookToken($userId);
            return $refreshedToken ?? $accessToken;
        }
        
        return $accessToken;
    }

    /**
     * Check if token is expired
     */
    public function isTokenExpired($userId, $provider)
    {
        if ($provider === Integration::PROVIDER_GMAIL) {
            $integration = Integration::on('tenant')
                ->where('provider', Integration::PROVIDER_GMAIL)
                ->where('key', 'access_token')
                ->where('master_id', $userId)
                ->first();

            if (!$integration || !$integration->expires_at) {
                return true;
            }

            return now()->greaterThan($integration->expires_at->subMinutes(5));
            
        } elseif ($provider === Integration::PROVIDER_OUTLOOK) {
            $integration = Integration::on('tenant')
                ->where('provider', Integration::PROVIDER_OUTLOOK)
                ->where('key', 'config')
                ->where('master_id', $userId)
                ->first();

            if (!$integration) {
                return true;
            }

            $config = json_decode($integration->value, true);
            $expiresAt = $config['expires_at'] ?? null;

            if (!$expiresAt) {
                return true;
            }

            return now()->greaterThan(\Carbon\Carbon::createFromTimestamp($expiresAt)->subMinutes(5));
        }

        return true;
    }
}