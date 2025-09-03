<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class WhatsAppTokenService
{
    public function getValidToken(): string
    {
        // Check if we have a cached valid token
        $cachedToken = Cache::get('meta_whatsapp_token');
        
        if ($cachedToken && $this->isTokenValid($cachedToken)) {
            return $cachedToken;
        }
        
        // Generate new long-lived token
        $newToken = $this->generateLongLivedToken();
        
        if ($newToken) {
            // Cache for 50 days (tokens last 60 days)
            Cache::put('meta_whatsapp_token', $newToken, now()->addDays(50));
            return $newToken;
        }
        
        // Fallback to env token
        return config('services.meta.token');
    }
    
    private function isTokenValid(string $token): bool
    {
        $response = Http::get("https://graph.facebook.com/me", [
            'access_token' => $token
        ]);
        
        return $response->successful();
    }
    
    private function generateLongLivedToken(): ?string
    {
        // You would implement this based on your app's setup
        // This requires your app ID, app secret, and a short-lived token
        
        $appId = config('services.meta.app_id');
        $appSecret = config('services.meta.app_secret');
        $shortToken = config('services.meta.short_token');
        
        if (!$appId || !$appSecret || !$shortToken) {
            Log::warning('Missing Meta app credentials for token refresh');
            return null;
        }
        
        $response = Http::get('https://graph.facebook.com/oauth/access_token', [
            'grant_type' => 'fb_exchange_token',
            'client_id' => $appId,
            'client_secret' => $appSecret,
            'fb_exchange_token' => $shortToken
        ]);
        
        if ($response->successful()) {
            return $response->json()['access_token'];
        }
        
        Log::error('Failed to refresh WhatsApp token', [
            'response' => $response->body()
        ]);
        
        return null;
    }
}