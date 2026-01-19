<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;

class OutlookCalendarController extends Controller
{
    /**
     * Step 4: OAuth Redirect Endpoint
     */
    public function redirect(Request $request)
    {
        $tenantIdentifier = $request->header('x-tenant') ?? $request->query('tenantname');
        
        $clientId = config('services.outlook_calendar.client_id');
        $redirectUri = config('services.outlook_calendar.redirect_uri');
        $scope = config('services.outlook_calendar.scope');
        $authority = config('services.outlook_calendar.authority');

        // State to prevent CSRF and pass context
        $state = base64_encode(json_encode([
            'user_id' => auth()->id(),
            'tenant'  => $tenantIdentifier,
            'nonce'   => bin2hex(random_bytes(16))
        ]));

        $authUrl = "{$authority}/oauth2/v2.0/authorize" .
            "?client_id={$clientId}" .
            "&response_type=code" .
            "&redirect_uri=" . urlencode($redirectUri) .
            "&response_mode=query" .
            "&scope=" . urlencode($scope) .
            "&state={$state}";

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

            // Decode state
            $stateData = json_decode(base64_decode($state), true);
            $userId = $stateData['user_id'] ?? null;
            
            if (!$userId) {
                // Determine user logic if state is lost (fallback)
                 return response()->json(['error' => 'User context missing'], 400); 
            }

            // Exchange Code for Token
            $response = Http::asForm()->post(config('services.outlook_calendar.authority') . '/oauth2/v2.0/token', [
                'client_id' => config('services.outlook_calendar.client_id'),
                'client_secret' => config('services.outlook_calendar.client_secret'),
                'scope' => config('services.outlook_calendar.scope'),
                'code' => $code,
                'redirect_uri' => config('services.outlook_calendar.redirect_uri'),
                'grant_type' => 'authorization_code',
            ]);

            if ($response->failed()) {
                Log::error('Outlook Auth Error: ' . $response->body());
                return response()->json(['error' => 'Failed to retrieve access token'], 400);
            }

            $tokenData = $response->json();
            $accessToken = $tokenData['access_token'];
            $refreshToken = $tokenData['refresh_token'] ?? null;
            $expiresIn = $tokenData['expires_in'];

            // Get User Info (Email)
            $userResponse = Http::withToken($accessToken)
                ->get('https://graph.microsoft.com/v1.0/me');

            $email = $userResponse->successful() 
                ? $userResponse->json()['mail'] ?? $userResponse->json()['userPrincipalName'] 
                : 'Unknown';

            // Prepare Payload
            $payload = [
                'access_token'  => $accessToken,
                'refresh_token' => $refreshToken, 
                'expires_in'    => $expiresIn,
                'created'       => time(),
            ];

             // If we didn't get a refresh token, try to find an existing one to preserve it
             if (empty($payload['refresh_token'])) {
                $existing = Integration::where('provider', 'outlook_calendar')
                    ->where('master_id', $userId)
                    ->where('key', 'credentials')
                    ->first();
                
                if ($existing) {
                    $existingDecrypted = json_decode(Crypt::decryptString($existing->value), true);
                    $payload['refresh_token'] = $existingDecrypted['refresh_token'] ?? null;
                }
            }

            // Save to DB
            Integration::updateOrCreate(
                [
                    'provider'  => 'outlook_calendar',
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

            if ($request->wantsJson()) {
                return response()->json([
                    'message' => 'Outlook Calendar connected successfully',
                    'email' => $email
                ]);
            }

            $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            return redirect("$frontendUrl/details/params?integration=outlook_calendar&status=success");

        } catch (\Exception $e) {
            Log::error('Outlook Callback Exception: ' . $e->getMessage());
            return response()->json(['error' => 'Internal Server Error'], 500);
        }
    }

    /**
     * Create Microsoft Teams Meeting
     */
    public function createMeeting(Request $request)
    {
        $request->validate([
            'summary' => 'required|string',
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
        ]);

        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Outlook Calendar not connected'], 400);
        }

        try {
            // Decrypt token
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $data['access_token'];
            $refreshToken = $data['refresh_token'] ?? null;
            $created = $data['created'] ?? 0;
            $expiresIn = $data['expires_in'] ?? 3599;

            // Check Expiry & Refresh
            if (time() >= ($created + $expiresIn - 60)) {
                if ($refreshToken) {
                     $response = Http::asForm()->post(config('services.outlook_calendar.authority') . '/oauth2/v2.0/token', [
                        'client_id' => config('services.outlook_calendar.client_id'),
                        'client_secret' => config('services.outlook_calendar.client_secret'),
                        'scope' => config('services.outlook_calendar.scope'),
                        'refresh_token' => $refreshToken,
                        'grant_type' => 'refresh_token',
                    ]);

                    if ($response->failed()) {
                        return response()->json(['error' => 'Token expired and refresh failed'], 401);
                    }

                    $newTokenData = $response->json();
                    $accessToken = $newTokenData['access_token'];
                    $data['access_token'] = $accessToken;
                    $data['expires_in'] = $newTokenData['expires_in'];
                    $data['created'] = time();
                    if(isset($newTokenData['refresh_token'])) {
                        $data['refresh_token'] = $newTokenData['refresh_token'];
                    }

                    $integration->value = Crypt::encryptString(json_encode($data));
                    $integration->save();

                } else {
                     return response()->json(['error' => 'Token expired and no refresh token available'], 401);
                }
            }

            // Create Online Meeting
            $startTime = \Carbon\Carbon::parse($request->start_time)->toIso8601String();
            $endTime = \Carbon\Carbon::parse($request->end_time)->toIso8601String();

            // https://graph.microsoft.com/v1.0/me/onlineMeetings  (Standalone/Business)
            // Or create a Calendar Event with isOnlineMeeting=true
            
            $graphUrl = 'https://graph.microsoft.com/v1.0/me/events';
            
            $eventPayload = [
                'subject' => $request->summary,
                'body' => [
                    'contentType' => 'HTML',
                    'content' => $request->description ?? ''
                ],
                'start' => [
                    'dateTime' => $startTime,
                    'timeZone' => 'UTC'
                ],
                'end' => [
                    'dateTime' => $endTime,
                    'timeZone' => 'UTC'
                ],
                'isOnlineMeeting' => true,
                'onlineMeetingProvider' => 'teamsForBusiness' // or 'skypeForBusiness', 'teamsForBusiness' is standard for O365
            ];

            $response = Http::withToken($accessToken)
                ->post($graphUrl, $eventPayload);
            
            if ($response->failed()) {
                 // Fallback if 'teamsForBusiness' is not enabled/supported for this account type (e.g. personal)
                 // Personal accounts often need 'onlineMeetingProvider' => 'skypeForConsumer' or just cannot create Teams meetings via Graph easily without specific business license.
                 Log::error("Graph Create Event Error: " .$response->body());
                 return response()->json(['error' => 'Failed to create meeting on Microsoft Graph'], 500);
            }

            $eventData = $response->json();

            return response()->json([
                'message' => 'Meeting created successfully',
                'meet_link' => $eventData['onlineMeeting']['joinUrl'] ?? null, // Teams Link
                'html_link' => $eventData['webLink'] ?? null,    // Outlook Web Link
                'event_id' => $eventData['id']
            ]);

        } catch (\Exception $e) {
            Log::error('Create Outlook Meeting Failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create meeting: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Check Status
     */
    public function status()
    {
        $integration = Integration::where('provider', 'outlook_calendar')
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
     * Disconnect
     */
    public function disconnect()
    {
        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if ($integration) {
            $integration->delete();
        }

        return response()->json(['message' => 'Disconnected successfully']);
    }
}
