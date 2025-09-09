<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Tenant\GoogleDriveIntegration;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\MediaStorageSetting;
use Google\Client as GoogleClient;
use Illuminate\Support\Str;
use Illuminate\Http\Request;

class GoogleConnectController extends Controller
{
    protected function client(): GoogleClient
    {
        $tenantIdentifier = request()->header('x-tenant') ?? request()->query('tenantname');
        $redirectUri = route('google.drive.callback');
        
        // Add tenant parameter to redirect URI if needed
        if ($tenantIdentifier) {
            $redirectUri .= '?tenantname=' . $tenantIdentifier;
        }
        
        $client = new GoogleClient();
        $client->setClientId(config('services.google.client_id'));
        $client->setClientSecret(config('services.google.client_secret'));
        $client->setRedirectUri($redirectUri);
        $client->setAccessType('offline');
        $client->setPrompt('consent');
        $client->setScopes(['https://www.googleapis.com/auth/drive']);
        
        return $client;
    }

    public function redirect(Request $request)
    {
        $tenantIdentifier = $request->header('x-tenant') ?? $request->query('tenantname');
        
        if (!$tenantIdentifier) {
            return response()->json(['message' => 'Tenant identifier required'], 400);
        }
        
        $state = ['tenant' => $tenantIdentifier];
        $client = $this->client();
        $client->setState(base64_encode(json_encode($state)));
        
        return response()->json(['url' => $client->createAuthUrl()]);
    }

    public function callback(Request $request)
    {
        try {
            // Get tenant identifier from state parameter
            $state = $request->query('state');

            if (!$state) {
                return response()->json(['message' => 'Tenant context missing in OAuth callback'], 400);
            }

            $stateData = json_decode(base64_decode($state), true);
            $tenantIdentifier = $stateData['tenant'] ?? null;

            if (!$tenantIdentifier) {
                return response()->json(['message' => 'Tenant identifier not found in state'], 400);
            }

            // Set tenant context
            $company = Company::on('mysql')->where('identifier', $tenantIdentifier)->first();

            if (!$company) {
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
                return response()->json(['message' => 'Failed to connect to tenant database'], 500);
            }

            // Exchange authorization code for tokens
            $client = $this->client();
            $token = $client->fetchAccessTokenWithAuthCode($request->query('code'));

            if (isset($token['error'])) {
                return response()->json(['message' => 'Google OAuth error: ' . $token['error_description']], 422);
            }

            if (!isset($token['refresh_token'])) {
                return response()->json(['message' => 'Could not obtain refresh token. Make sure to approve consent.'], 422);
            }

            // Save Google Drive configuration for this tenant
            $googleDriveIntegration = GoogleDriveIntegration::on('tenant')->first();

            if (!$googleDriveIntegration) {
                $googleDriveIntegration = new GoogleDriveIntegration();
                $googleDriveIntegration->id = (string) Str::uuid();
            }

            $googleDriveIntegration->client_id = config('services.google.client_id');
            $googleDriveIntegration->client_secret = config('services.google.client_secret');
            $googleDriveIntegration->refresh_token = $token['refresh_token'];
            $googleDriveIntegration->save();

            // Update media storage settings for this tenant
            $mediaStorage = MediaStorageSetting::on('tenant')->first();

            if (!$mediaStorage) {
                $mediaStorage = new MediaStorageSetting();
            }

            $mediaStorage->provider = MediaStorageSetting::PROVIDER_GOOGLE_DRIVE;
            $mediaStorage->status = 'connected';
            $mediaStorage->connected_at = now();
            $mediaStorage->save();

            return response()->json([
                'message' => 'Google Drive connected successfully for tenant: ' . $tenantIdentifier,
                'tenant' => $tenantIdentifier
            ]);
        } catch (\Exception $e) {
            \Log::error('Google OAuth callback failed: ' . $e->getMessage(), [
                'exception' => $e,
                'request' => $request->all()
            ]);

            return response()->json([
                'message' => 'Failed to complete Google OAuth process',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }
}
