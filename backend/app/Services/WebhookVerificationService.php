<?php
// app/Services/WebhookVerificationService.php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class WebhookVerificationService
{
    public function verify(Request $request, string $source): bool
    {
        return match($source) {
            'facebook' => $this->verifyFacebook($request),
            'google_ads' => $this->verifyGoogleAds($request),
            'linkedin' => $this->verifyLinkedIn($request),
            'slack' => $this->verifySlack($request),
            'github' => $this->verifyGitHub($request),
            'stripe' => $this->verifyStripe($request),
            'shopify' => $this->verifyShopify($request),
            'twitter' => $this->verifyTwitter($request),
            'instagram' => $this->verifyInstagram($request),
            'tiktok' => $this->verifyTikTok($request),
            'zapier', 'make' => $this->verifyAutomationPlatform($request, $source),
            'hubspot', 'salesforce' => $this->verifyCRM($request, $source),
            'calendly' => $this->verifyCalendly($request),
            'typeform' => $this->verifyTypeform($request),
            default => $this->verifyGeneric($request, $source)
        };
    }

    public function handleVerification(Request $request, string $source)
    {
        return match($source) {
            'facebook' => $this->handleFacebookVerification($request),
            'slack' => $this->handleSlackVerification($request),
            'linkedin' => $this->handleLinkedInVerification($request),
            default => response()->json(['error' => 'Verification not supported'], 400)
        };
    }

    private function verifyFacebook(Request $request): bool
    {
        // Facebook uses hub.verify_token for initial verification
        // For actual webhooks, they sign requests with X-Hub-Signature-256
        $signature = $request->header('X-Hub-Signature-256');
        if (!$signature) return false;

        $payload = $request->getContent();
        $expectedSignature = 'sha256=' . hash_hmac('sha256', $payload, config('services.facebook.app_secret'));

        return hash_equals($expectedSignature, $signature);
    }

    private function handleFacebookVerification(Request $request)
    {
        $mode = $request->get('hub_mode');
        $token = $request->get('hub_verify_token');
        $challenge = $request->get('hub_challenge');

        if ($mode === 'subscribe' && $token === config('services.facebook.verify_token')) {
            return response($challenge);
        }

        return response()->json(['error' => 'Verification failed'], 403);
    }

    private function verifyGoogleAds(Request $request): bool
    {
        // Google Ads uses JWT tokens
        $authHeader = $request->header('Authorization');
        if (!$authHeader || !Str::startsWith($authHeader, 'Bearer ')) {
            return false;
        }

        // Implement JWT verification for Google Ads
        $token = Str::after($authHeader, 'Bearer ');
        return $this->verifyGoogleJWT($token);
    }

    private function verifyLinkedIn(Request $request): bool
    {
        $signature = $request->header('X-LinkedIn-Signature');
        if (!$signature) return false;

        $payload = $request->getContent();
        $expectedSignature = base64_encode(hash_hmac('sha256', $payload, config('services.linkedin.client_secret'), true));

        return hash_equals($expectedSignature, $signature);
    }

    private function handleLinkedInVerification(Request $request)
    {
        $challengeCode = $request->get('challengeCode');
        if ($challengeCode) {
            return response()->json(['challengeCode' => $challengeCode]);
        }

        return response()->json(['error' => 'Verification failed'], 400);
    }

    private function verifySlack(Request $request): bool
    {
        $signature = $request->header('X-Slack-Signature');
        $timestamp = $request->header('X-Slack-Request-Timestamp');

        if (!$signature || !$timestamp) return false;

        // Prevent replay attacks
        if (abs(time() - $timestamp) > 300) return false;

        $body = $request->getContent();
        $sigBase = "v0:{$timestamp}:{$body}";
        $expectedSignature = 'v0=' . hash_hmac('sha256', $sigBase, config('services.slack.signing_secret'));

        return hash_equals($expectedSignature, $signature);
    }

    private function handleSlackVerification(Request $request)
    {
        // Slack uses challenge parameter for URL verification
        $challenge = $request->get('challenge');
        if ($challenge) {
            return response()->json(['challenge' => $challenge]);
        }

        return response()->json(['error' => 'Verification failed'], 400);
    }

    private function verifyStripe(Request $request): bool
    {
        $signature = $request->header('Stripe-Signature');
        if (!$signature) return false;

        $payload = $request->getContent();
        $secret = config('services.stripe.webhook_secret');

        try {
            \Stripe\Webhook::constructEvent($payload, $signature, $secret);
            return true;
        } catch (\Exception $e) {
            Log::error('Stripe webhook verification failed: ' . $e->getMessage());
            return false;
        }
    }

    private function verifyShopify(Request $request): bool
    {
        $hmacHeader = $request->header('X-Shopify-Hmac-Sha256');
        if (!$hmacHeader) return false;

        $payload = $request->getContent();
        $calculatedHmac = base64_encode(hash_hmac('sha256', $payload, config('services.shopify.client_secret'), true));

        return hash_equals($calculatedHmac, $hmacHeader);
    }

    private function verifyTikTok(Request $request): bool
    {
        $signature = $request->header('X-Tiktok-Signature');
        if (!$signature) return false;

        $payload = $request->getContent();
        $expectedSignature = hash_hmac('sha256', $payload, config('services.tiktok.client_secret'));

        return hash_equals($expectedSignature, $signature);
    }

    private function verifyCRM(Request $request, string $crm): bool
    {
        // Generic CRM verification - check for API key or signature
        $apiKey = $request->header('X-API-Key') ?? $request->get('api_key');
        $expectedKey = config("services.{$crm}.webhook_key");

        return $apiKey && hash_equals($expectedKey, $apiKey);
    }

    private function verifyAutomationPlatform(Request $request, string $platform): bool
    {
        // Zapier/Make often use simple API keys
        $apiKey = $request->header('X-API-Key') ?? $request->get('api_key');
        $expectedKey = config("services.{$platform}.webhook_key");

        return $apiKey && hash_equals($expectedKey, $apiKey);
    }

    private function verifyCalendly(Request $request): bool
    {
        $signature = $request->header('X-Calendly-Signature');
        if (!$signature) return false;

        $payload = $request->getContent();
        $expectedSignature = hash_hmac('sha256', $payload, config('services.calendly.webhook_secret'));

        return hash_equals($expectedSignature, $signature);
    }

    private function verifyTypeform(Request $request): bool
    {
        $signature = $request->header('X-Typeform-Signature');
        if (!$signature) return false;

        $payload = $request->getContent();
        $expectedSignature = hash_hmac('sha256', $payload, config('services.typeform.webhook_secret'));

        return hash_equals($expectedSignature, $signature);
    }

    private function verifyGeneric(Request $request, string $source): bool
    {
        // For custom/unknown sources, implement basic IP whitelisting or API key check
        $allowedIPs = config('services.webhook.allowed_ips', []);
        $apiKey = $request->header('X-API-Key');

        if (!empty($allowedIPs) && !in_array($request->ip(), $allowedIPs)) {
            return false;
        }

        if ($apiKey) {
            $expectedKey = config("services.{$source}.webhook_key");
            return $expectedKey && hash_equals($expectedKey, $apiKey);
        }

        // If no specific verification, allow by default (for testing)
        return config('app.env') !== 'production';
    }

    private function verifyGoogleJWT(string $token): bool
    {
        // Implement Google JWT verification
        try {
            $client = new \Google_Client();
            $payload = $client->verifyIdToken($token);
            return (bool) $payload;
        } catch (\Exception $e) {
            Log::error('Google JWT verification failed: ' . $e->getMessage());
            return false;
        }
    }
}