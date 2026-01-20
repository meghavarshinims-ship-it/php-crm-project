<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Google\Client as GoogleClient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;

class GoogleCalendarController extends Controller
{
    private function getClient()
    {
        $client = new GoogleClient();
        $client->setClientId(config('services.google_calendar.client_id'));
        $client->setClientSecret(config('services.google_calendar.client_secret'));
        $client->setRedirectUri(config('services.google_calendar.redirect_uri'));
        $client->setAccessType('offline'); // Critical for refresh token
        $client->setPrompt('consent');     // Force approval to ensure refresh token is returned
        $client->setScopes([
            'https://www.googleapis.com/auth/calendar.events', 
            'https://www.googleapis.com/auth/userinfo.email' // To get the connected email
        ]);

        return $client;
    }

    /**
     * Step 4: OAuth Redirect Endpoint
     */
    public function redirect(Request $request)
    {
        $client = $this->getClient();
        
        // Extract tenant identifier from request
        $tenantIdentifier = $request->attributes->get('requestIdentifier') 
                         ?? $request->header('x-tenant') 
                         ?? $request->query('tenantname');
        
        // State to prevent CSRF and pass context (including tenant for callback)
        $state = base64_encode(json_encode([
            'user_id' => auth()->id(),
            'tenant'  => $tenantIdentifier,
            'nonce'   => bin2hex(random_bytes(16))
        ]));

        $client->setState($state);
        $authUrl = $client->createAuthUrl();

        return response()->json(['url' => $authUrl]);
    }

    /**
     * Step 5: OAuth Callback Endpoint
     */
    public function callback(Request $request)
    {
        try {
            $code = $request->input('code');
            $state = $request->input('state');

            if (!$code) {
                return response()->json(['error' => 'Authorization code missing'], 400);
            }

            // Decode state (In production, verify nonce from session/cache)
            $stateData = json_decode(base64_decode($state), true);
            $userId = $stateData['user_id'];
            $tenantIdentifier = $stateData['tenant'] ?? null;
            
            // CRITICAL: Reconnect to the correct tenant database before any Integration queries
            if ($tenantIdentifier) {
                Log::info('Google Calendar Callback: Reconnecting to tenant', ['tenant' => $tenantIdentifier]);
                
                $company = \App\Models\Company::where('identifier', $tenantIdentifier)->first();
                
                if ($company) {
                    \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                    \Illuminate\Support\Facades\DB::purge('tenant');
                    \Illuminate\Support\Facades\DB::reconnect('tenant');
                    Log::info('Google Calendar Callback: Successfully reconnected to tenant database', ['database' => $company->database_name]);
                } else {
                    Log::error('Google Calendar Callback: Tenant not found', ['tenant' => $tenantIdentifier]);
                    return response()->json(['error' => 'Tenant not found'], 400);
                }
            } else {
                Log::warning('Google Calendar Callback: No tenant identifier in state, attempting fallback');
                
                // Fallback 1: Try default tenant from env
                $defaultTenant = env('DEFAULT_TENANT');
                if ($defaultTenant) {
                    $company = \App\Models\Company::where('identifier', $defaultTenant)->first();
                    if ($company) {
                        \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                        \Illuminate\Support\Facades\DB::purge('tenant');
                        \Illuminate\Support\Facades\DB::reconnect('tenant');
                        Log::info('Google Calendar Callback: Using default tenant', ['tenant' => $defaultTenant, 'database' => $company->database_name]);
                    }
                } else {
                    // Fallback 2: Use first available company
                    $company = \App\Models\Company::first();
                    if ($company) {
                        \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                        \Illuminate\Support\Facades\DB::purge('tenant');
                        \Illuminate\Support\Facades\DB::reconnect('tenant');
                        Log::info('Google Calendar Callback: Using first available tenant', ['tenant' => $company->identifier, 'database' => $company->database_name]);
                    } else {
                        Log::error('Google Calendar Callback: No tenant available');
                        return response()->json(['error' => 'No tenant configuration found'], 500);
                    }
                }
            }
            
            
            // Initialize Client
            $client = $this->getClient();
            $token = $client->fetchAccessTokenWithAuthCode($code);

            if (isset($token['error'])) {
                Log::error('Google Auth Error: ' . json_encode($token));
                return response()->json(['error' => 'Failed to retrieve access token'], 400);
            }

            // Get User Info to identify the account
            $client->setAccessToken($token);
            $oauth2 = new \Google\Service\Oauth2($client);
            $userInfo = $oauth2->userinfo->get();
            $email = $userInfo->email;

            // Step 6: Token Encryption & Database Storage
            // We store the Refresh Token securely. Access tokens can be regenerated.
            // If the response doesn't have a refresh token (re-auth without prompt), we might miss it. 
            // That's why we use prompt='consent'.
            
            $payload = [
                'access_token'  => $token['access_token'],
                'refresh_token' => $token['refresh_token'] ?? null, // Might be null if not returned
                'expires_in'    => $token['expires_in'],
                'created'       => $token['created'],
            ];

            // If we didn't get a refresh token, try to find an existing one to preserve it
            if (empty($payload['refresh_token'])) {
                $existing = Integration::where('provider', 'google_calendar')
                    ->where('master_id', $userId)
                    ->where('key', 'credentials')
                    ->first();
                
                if ($existing) {
                    $existingDecrypted = json_decode(Crypt::decryptString($existing->value), true);
                    $payload['refresh_token'] = $existingDecrypted['refresh_token'] ?? null;
                }
            }

            // Save/Update in Integration Table
            // We use 'credentials' as the key to store the full token blob
            Integration::updateOrCreate(
                [
                    'provider'  => 'google_calendar',
                    'key'       => 'credentials',
                    'master_id' => $userId,
                ],
                [
                    'value'             => Crypt::encryptString(json_encode($payload)),
                    'connected_account' => $email,
                    'status'            => 'connected',
                    'last_sync_at'      => now(),
                    'connected_at'      => now(),
                ]
            );

            // Redirect to frontend success page
            // Assuming the frontend app is listening on localhost:8000 or similar, or just a JSON success for now
            // But usually this is a browser redirect. 
            // We'll return a JSON response if this is an API-only flow, or a redirect.
            // The prompt implies a "web application", so a redirect to the UI is standard.
            // I'll grab the frontend URL from config or fallback.
            
            if ($request->wantsJson()) {
                return response()->json([
                    'message' => 'Google Calendar connected successfully',
                    'email' => $email
                ]);
            }

            $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            return redirect("$frontendUrl/details/params?integration=google_calendar&status=success");

        } catch (\Exception $e) {
            Log::error('Google Calendar Callback Exception: ' . $e->getMessage());
            return response()->json(['error' => 'Internal Server Error'], 500);
        }
    }

    /**
     * Create a Google Meet Event
     */
    public function createMeeting(Request $request)
    {
        $request->validate([
            'summary' => 'required|string',
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
        ]);

        $integration = Integration::where('provider', 'google_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Google Calendar not connected'], 400);
        }

        try {
            // Decrypt token
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $data['access_token'];
            $refreshToken = $data['refresh_token'] ?? null;
            $created = $data['created'] ?? 0;
            $expiresIn = $data['expires_in'] ?? 3599;

            $client = $this->getClient();
            $client->setAccessToken($data);

            // Refresh if expired
            if ($client->isAccessTokenExpired()) {
                if ($refreshToken) {
                    $newToken = $client->fetchAccessTokenWithRefreshToken($refreshToken);
                    
                    if (isset($newToken['error'])) {
                        return response()->json(['error' => 'Token expired and refresh failed'], 401);
                    }

                    // Update DB with new token
                    $data['access_token'] = $newToken['access_token'];
                    $data['expires_in'] = $newToken['expires_in'];
                    $data['created'] = time();
                    $integration->value = Crypt::encryptString(json_encode($data));
                    $integration->save();
                } else {
                     return response()->json(['error' => 'Token expired and no refresh token available'], 401);
                }
            }

            // Create Event
            $service = new \Google\Service\Calendar($client);
            $event = new \Google\Service\Calendar\Event([
                'summary' => $request->summary,
                'description' => $request->description ?? '',
                'start' => ['dateTime' => \Carbon\Carbon::parse($request->start_time)->toIso8601String()],
                'end' => ['dateTime' => \Carbon\Carbon::parse($request->end_time)->toIso8601String()],
                'conferenceData' => [
                    'createRequest' => [
                        'requestId' => uniqid(),
                        'conferenceSolutionKey' => ['type' => 'hangoutsMeet']
                    ]
                ]
            ]);

            $calendarId = 'primary';
            $event = $service->events->insert($calendarId, $event, ['conferenceDataVersion' => 1]);

            return response()->json([
                'message' => 'Meeting created successfully',
                'meet_link' => $event->hangoutLink,
                'html_link' => $event->htmlLink,
                'event_id' => $event->id
            ]);

        } catch (\Exception $e) {
            Log::error('Create Meeting Failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create meeting: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Step 7: Integration Status API
     */
    public function status()
    {
        $integration = Integration::where('provider', 'google_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['connected' => false]);
        }

        return response()->json([
            'connected' => true,
            'account'   => $integration->connected_account,
            'synced_at' => $integration->last_sync_at
        ]);
    }

    /**
     * Step 8: Disconnect & Revoke Logic
     */
    public function disconnect()
    {
        $integration = Integration::where('provider', 'google_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['message' => 'Not connected'], 400);
        }

        // Try to revoke the token on Google side
        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $token = $data['access_token'] ?? null;
            
            if ($token) {
                Http::post('https://oauth2.googleapis.com/revoke', [
                    'token' => $token
                ]);
            }
        } catch (\Exception $e) {
            // Ignore revocation errors (token might be invalid already)
            Log::warning('Google Token Revocation Failed: ' . $e->getMessage());
        }

        // Delete from DB
        $integration->delete();

        return response()->json(['message' => 'Disconnected successfully']);
    }
}
