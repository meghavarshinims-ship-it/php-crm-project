<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Carbon\Carbon;

class OutlookCalendarController extends Controller
{
    /**
     * Step 4: OAuth Redirect Endpoint
     */
    public function redirect(Request $request)
    {
        $clientId    = config('services.outlook_calendar.client_id');
        $redirectUri = config('services.outlook_calendar.redirect_uri');
        $scope       = config('services.outlook_calendar.scope');
        $authority   = config('services.outlook_calendar.authority');

        // Get tenant identifier from request
        $tenantIdentifier = $request->attributes->get('requestIdentifier') 
                         ?? $request->header('x-tenant') 
                         ?? $request->query('tenantname');

        // Include tenant identifier in state for callback
        $state = base64_encode(json_encode([
            'user_id' => auth()->id(),
            'tenant'  => $tenantIdentifier,
            'nonce'   => bin2hex(random_bytes(16)),
        ]));

        $authUrl = "{$authority}/oauth2/v2.0/authorize"
            . "?client_id={$clientId}"
            . "&response_type=code"
            . "&redirect_uri=" . urlencode($redirectUri)
            . "&response_mode=query"
            . "&scope=" . urlencode($scope)
            . "&state={$state}";

        return response()->json(['url' => $authUrl]);
    }

    /**
     * Step 5: OAuth Callback Endpoint
     */
    public function callback(Request $request)
    {
        try {
            $code  = $request->input('code');
            $state = $request->input('state');

            if (!$code || !$state) {
                return response()->json(['error' => 'Authorization data missing'], 400);
            }

            // Decode state to get user_id and tenant
            $stateData = json_decode(base64_decode($state), true);
            $userId    = $stateData['user_id'] ?? null;
            $tenantIdentifier = $stateData['tenant'] ?? null;

            if (!$userId) {
                return response()->json(['error' => 'User context missing'], 400);
            }

            // Set up tenant database connection before any queries
            if ($tenantIdentifier) {
                $company = \App\Models\Company::where('identifier', $tenantIdentifier)->first();
                if ($company) {
                    \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                    \Illuminate\Support\Facades\DB::purge('tenant');
                    \Illuminate\Support\Facades\DB::reconnect('tenant');
                    Log::info('Outlook Callback: Tenant database connected', [
                        'tenant' => $tenantIdentifier,
                        'database' => $company->database_name
                    ]);
                } else {
                    Log::error('Outlook Callback: Tenant not found', ['tenant' => $tenantIdentifier]);
                    return response()->json(['error' => 'Tenant not found'], 404);
                }
            } else {
                Log::warning('Outlook Callback: No tenant identifier in state, attempting fallback');
                
                // Fallback 1: Try default tenant from env
                $defaultTenant = env('DEFAULT_TENANT');
                if ($defaultTenant) {
                    $company = \App\Models\Company::where('identifier', $defaultTenant)->first();
                    if ($company) {
                        \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                        \Illuminate\Support\Facades\DB::purge('tenant');
                        \Illuminate\Support\Facades\DB::reconnect('tenant');
                        Log::info('Outlook Callback: Using default tenant', ['tenant' => $defaultTenant, 'database' => $company->database_name]);
                    }
                } else {
                    // Fallback 2: Use first available company
                    $company = \App\Models\Company::first();
                    if ($company) {
                        \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                        \Illuminate\Support\Facades\DB::purge('tenant');
                        \Illuminate\Support\Facades\DB::reconnect('tenant');
                        Log::info('Outlook Callback: Using first available tenant', ['tenant' => $company->identifier, 'database' => $company->database_name]);
                    } else {
                        Log::error('Outlook Callback: No tenant available');
                        return response()->json(['error' => 'No tenant configuration found'], 500);
                    }
                }
            }


            /**
             * Exchange Code for Token
             */
            $tokenResponse = Http::asForm()->post(
                config('services.outlook_calendar.authority') . '/oauth2/v2.0/token',
                [
                    'client_id'     => config('services.outlook_calendar.client_id'),
                    'client_secret' => config('services.outlook_calendar.client_secret'),
                    'scope'         => config('services.outlook_calendar.scope'),
                    'code'          => $code,
                    'redirect_uri'  => config('services.outlook_calendar.redirect_uri'),
                    'grant_type'    => 'authorization_code',
                ]
            );

            if ($tokenResponse->failed()) {
                Log::error('Outlook Auth Error', ['response' => $tokenResponse->json()]);
                return response()->json(['error' => 'Failed to retrieve access token'], 400);
            }

            $tokenData = $tokenResponse->json();

            /**
             * Get Connected Account Email
             */
            $userResponse = Http::withToken($tokenData['access_token'])
                ->get('https://graph.microsoft.com/v1.0/me');

            $email = $userResponse->successful()
                ? ($userResponse->json()['mail']
                    ?? $userResponse->json()['userPrincipalName']
                    ?? 'Unknown')
                : 'Unknown';

            /**
             * Token Payload (same structure as Google)
             */
            $payload = [
                'access_token'  => $tokenData['access_token'],
                'refresh_token' => $tokenData['refresh_token'] ?? null,
                'expires_in'    => $tokenData['expires_in'],
                'created'       => time(),
            ];

            /**
             * Preserve Refresh Token if missing
             */
            if (empty($payload['refresh_token'])) {
                $existing = Integration::where('provider', 'outlook_calendar')
                    ->where('master_id', $userId)
                    ->where('key', 'credentials')
                    ->first();

                if ($existing) {
                    $existingPayload = json_decode(
                        Crypt::decryptString($existing->value),
                        true
                    );
                    $payload['refresh_token'] = $existingPayload['refresh_token'] ?? null;
                }
            }

            /**
             * Save / Update Integration
             */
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
                    'email'   => $email,
                ]);
            }

            $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            return redirect("{$frontendUrl}/details/params?integration=outlook_calendar&status=success");

        } catch (\Exception $e) {
            Log::error('Outlook Callback Exception', ['message' => $e->getMessage()]);
            return response()->json(['error' => 'Internal Server Error'], 500);
        }
    }

    /**
     * Create Microsoft Teams Meeting
     */
    public function createMeeting(Request $request)
    {
        $request->validate([
            'summary'    => 'required|string',
            'start_time' => 'required|date',
            'end_time'   => 'required|date|after:start_time',
        ]);

        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Outlook Calendar not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);

            $accessToken  = $data['access_token'];
            $refreshToken = $data['refresh_token'] ?? null;
            $created      = $data['created'];
            $expiresIn    = $data['expires_in'];

            /**
             * Refresh Token if Expired (same idea as Google)
             */
            if (time() >= ($created + $expiresIn - 60)) {
                if (!$refreshToken) {
                    return response()->json(['error' => 'Token expired'], 401);
                }

                $refreshResponse = Http::asForm()->post(
                    config('services.outlook_calendar.authority') . '/oauth2/v2.0/token',
                    [
                        'client_id'     => config('services.outlook_calendar.client_id'),
                        'client_secret' => config('services.outlook_calendar.client_secret'),
                        'scope'         => config('services.outlook_calendar.scope'),
                        'refresh_token' => $refreshToken,
                        'grant_type'    => 'refresh_token',
                    ]
                );

                if ($refreshResponse->failed()) {
                    return response()->json(['error' => 'Token refresh failed'], 401);
                }

                $newToken = $refreshResponse->json();
                $data['access_token'] = $newToken['access_token'];
                $data['expires_in']   = $newToken['expires_in'];
                $data['created']      = time();
                $data['refresh_token'] = $newToken['refresh_token'] ?? $refreshToken;

                $integration->update([
                    'value' => Crypt::encryptString(json_encode($data))
                ]);

                $accessToken = $data['access_token'];
            }

            /**
             * Create Outlook Event with Teams Link
             */
            $eventResponse = Http::withToken($accessToken)->post(
                'https://graph.microsoft.com/v1.0/me/events',
                [
                    'subject' => $request->summary,
                    'start' => [
                        'dateTime' => Carbon::parse($request->start_time)->toIso8601String(),
                        'timeZone' => 'UTC',
                    ],
                    'end' => [
                        'dateTime' => Carbon::parse($request->end_time)->toIso8601String(),
                        'timeZone' => 'UTC',
                    ],
                    'isOnlineMeeting' => true,
                    'onlineMeetingProvider' => 'teamsForBusiness',
                ]
            );

            if ($eventResponse->failed()) {
                Log::error('Graph Create Event Error', ['body' => $eventResponse->body()]);
                return response()->json(['error' => 'Failed to create meeting'], 500);
            }

            $event = $eventResponse->json();

            return response()->json([
                'message'   => 'Meeting created successfully',
                'meet_link' => $event['onlineMeeting']['joinUrl'] ?? null,
                'event_id'  => $event['id'],
            ]);

        } catch (\Exception $e) {
            Log::error('Create Outlook Meeting Failed', ['message' => $e->getMessage()]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Get Outlook Calendar Connection Status
     */
    public function status()
    {
        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json([
                'connected' => false,
                'message' => 'Outlook Calendar not connected'
            ]);
        }

        return response()->json([
            'connected' => true,
            'status' => $integration->status,
            'connected_account' => $integration->connected_account,
            'connected_at' => $integration->connected_at,
            'last_sync_at' => $integration->last_sync_at,
        ]);
    }

    /**
     * Disconnect Outlook Calendar
     */
    public function disconnect()
    {
        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Outlook Calendar not connected'], 400);
        }

        $integration->delete();

        return response()->json([
            'message' => 'Outlook Calendar disconnected successfully'
        ]);
    }
}
