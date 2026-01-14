<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Services\TenantService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Cache;

class StripeConnectController extends Controller
{
    protected TenantService $tenantService;

    public function __construct(TenantService $tenantService)
    {
        $this->tenantService = $tenantService;
    }

    /**
     * Step 1: Generate OAuth URL and redirect to Stripe
     */
    public function connect(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Get company from user context
            $company = $this->getCompanyFromUser($user);
            
            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            // Generate state token for security
            // Generate state token for security
            $state = Str::random(40);
            
            // Store state in cache for 10 minutes (stateless API friendly)
            Cache::put('stripe_state_' . $user->id, $state, 600);
            Cache::put('stripe_company_' . $user->id, $company->id, 600);

            // Build Stripe OAuth URL
            $clientId = config('services.stripe.connect_client_id');
            $redirectUriConfig = config('services.stripe.redirect_uri');
            
            // Allow dynamic redirect URI from request or fallback to config
            $redirectUri = $request->input('redirect_url') ?? $redirectUriConfig;
            
            // Check if configured URI is already absolute (starts with http)
            if (!str_starts_with($redirectUri, 'http')) {
                $redirectUri = config('app.url') . $redirectUri;
            }
            
            $params = [
                'response_type' => 'code',
                'client_id' => $clientId,
                'scope' => 'read_write',
                'redirect_uri' => $redirectUri,
                'state' => $state,
            ];

            Log::info('Stripe Connect: Authorize redirect_uri', ['uri' => $redirectUri]);

            $authUrl = 'https://connect.stripe.com/oauth/authorize?' . http_build_query($params);

            return response()->json([
                'success' => true,
                'data' => [
                    'auth_url' => $authUrl,
                    'state' => $state
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Stripe Connect error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to initiate Stripe connection',
                'error' => config('app.debug') ? $e->getMessage() : null
            ], 500);
        }
    }

    /**
     * Step 2: Handle OAuth callback from Stripe
     */
    public function callback(Request $request): JsonResponse
    {
        try {
            $code = $request->get('code');
            $state = $request->get('state');
            $error = $request->get('error');

            // Check for errors
            if ($error) {
                Log::error('Stripe OAuth error', ['error' => $error]);
                return response()->json([
                    'success' => false,
                    'message' => 'Stripe authorization failed: ' . $error
                ], 400);
            }

            // Verify state token from cache
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            
            $sessionState = Cache::get('stripe_state_' . $user->id);
            if (!$state || $state !== $sessionState) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid state parameter'
                ], 403);
            }

            if (!$code) {
                return response()->json([
                    'success' => false,
                    'message' => 'Authorization code missing'
                ], 400);
            }

            // Exchange code for access token
            // Note: withoutVerifying() is used here to bypass local SSL certificate issues (cURL error 60)
            // In production, ensure your server has valid CA certificates.
            
            // Allow dynamic redirect URI from request or fallback to config (Must match the one used in connect)
            $redirectUriConfig = config('services.stripe.redirect_uri');
            $redirectUri = $request->input('redirect_url') ?? $redirectUriConfig;
             if (!str_starts_with($redirectUri, 'http')) {
                $redirectUri = config('app.url') . $redirectUri;
            }

            Log::info('Stripe Connect: Exchange redirect_uri', ['uri' => $redirectUri, 'code' => $code]);
            
            $clientId = config('services.stripe.connect_client_id');
            $clientSecret = config('services.stripe.secret');
            Log::info('Stripe Connect: Credentials used', [
                'client_id' => substr($clientId, 0, 8) . '...',
                'client_secret_prefix' => substr($clientSecret, 0, 8) . '...'
            ]);

            $response = Http::withoutVerifying()->asForm()->post('https://connect.stripe.com/oauth/token', [
                'grant_type' => 'authorization_code',
                'client_id' => config('services.stripe.connect_client_id'),
                'client_secret' => config('services.stripe.secret'),
                'code' => $code,
                'redirect_uri' => $redirectUri,
            ]);

            if (!$response->successful()) {
                Log::error('Stripe token exchange failed', [
                    'response' => $response->body()
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to exchange authorization code'
                ], 500);
            }

            $data = $response->json();
            
            // Get company ID from cache
            $companyId = Cache::get('stripe_company_' . $user->id);
            $company = Company::find($companyId);

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            // Save Stripe account details
            $company->update([
                'stripe_account_id' => $data['stripe_user_id'],
                'stripe_access_token' => Crypt::encryptString($data['access_token']),
                'stripe_refresh_token' => isset($data['refresh_token']) ? Crypt::encryptString($data['refresh_token']) : null,
                'stripe_publishable_key' => $data['stripe_publishable_key'] ?? null,
                'stripe_connected' => true,
                'stripe_connected_at' => now(),
            ]);

            // Clear cache
            Cache::forget('stripe_state_' . $user->id);
            Cache::forget('stripe_company_' . $user->id);

            Log::info('Stripe account connected', [
                'company_id' => $company->id,
                'stripe_account_id' => $data['stripe_user_id']
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Stripe account connected successfully',
                'data' => [
                    'stripe_account_id' => $data['stripe_user_id'],
                    'connected' => true
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Stripe callback error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to complete Stripe connection',
                'error' => config('app.debug') ? $e->getMessage() : null
            ], 500);
        }
    }

    /**
     * Get Stripe connection status
     */
    public function status(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            $company = $this->getCompanyFromUser($user);

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'connected' => $company->stripe_connected ?? false,
                    'stripe_account_id' => $company->stripe_account_id,
                    'connected_at' => $company->stripe_connected_at,
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get connection status'
            ], 500);
        }
    }

    /**
     * Disconnect Stripe account
     */
    public function disconnect(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            $company = $this->getCompanyFromUser($user);

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            // Revoke access token with Stripe
            if ($company->stripe_access_token) {
                try {
                    $accessToken = Crypt::decryptString($company->stripe_access_token);
                    Http::asForm()->post('https://connect.stripe.com/oauth/deauthorize', [
                        'client_id' => config('services.stripe.connect_client_id'),
                        'stripe_user_id' => $company->stripe_account_id,
                    ], [
                        'Authorization' => 'Bearer ' . $accessToken
                    ]);
                } catch (\Exception $e) {
                    Log::warning('Failed to revoke Stripe token', ['error' => $e->getMessage()]);
                }
            }

            // Clear company Stripe data
            $company->update([
                'stripe_account_id' => null,
                'stripe_access_token' => null,
                'stripe_refresh_token' => null,
                'stripe_publishable_key' => null,
                'stripe_connected' => false,
                'stripe_connected_at' => null,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Stripe account disconnected successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Stripe disconnect error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to disconnect Stripe account'
            ], 500);
        }
    }

    /**
     * Helper: Get company from user context
     */
    private function getCompanyFromUser($user): ?Company
    {
        // Method 1: If user has direct company relationship
        if (method_exists($user, 'company') && $user->company) {
            return $user->company;
        }

        // Method 2: Get from tenant context (your current structure)
        try {
            // Switch to tenant database if needed
            $tenantCompany = \App\Models\Tenant\Company::first();
            
            if ($tenantCompany && $tenantCompany->company_id) {
                // Get master company
                return Company::find($tenantCompany->company_id);
            }
        } catch (\Exception $e) {
            Log::warning('Failed to get company from tenant context', ['error' => $e->getMessage()]);
        }

        // Method 3: Get from authenticated user's company_id if available
        if (isset($user->company_id)) {
            return Company::find($user->company_id);
        }

        return null;
    }
}

