<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Carbon\Carbon;

class ZoomController extends Controller
{
    /**
     * Step 1: OAuth Redirect Endpoint
     */
    public function redirect(Request $request)
    {
        $clientId = config('services.zoom.client_id');
        $redirectUri = config('services.zoom.redirect_uri');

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

        $authUrl = "https://zoom.us/oauth/authorize"
            . "?response_type=code"
            . "&client_id={$clientId}"
            . "&redirect_uri=" . urlencode($redirectUri)
            . "&state={$state}";

        return response()->json(['url' => $authUrl]);
    }

    /**
     * Step 2: OAuth Callback Endpoint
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
                    Log::info('Zoom Callback: Tenant database connected', [
                        'tenant' => $tenantIdentifier,
                        'database' => $company->database_name
                    ]);
                } else {
                    Log::error('Zoom Callback: Tenant not found', ['tenant' => $tenantIdentifier]);
                    return response()->json(['error' => 'Tenant not found'], 404);
                }
            } else {
                Log::warning('Zoom Callback: No tenant identifier in state, attempting fallback');
                
                // Fallback 1: Try default tenant from env
                $defaultTenant = env('DEFAULT_TENANT');
                if ($defaultTenant) {
                    $company = \App\Models\Company::where('identifier', $defaultTenant)->first();
                    if ($company) {
                        \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                        \Illuminate\Support\Facades\DB::purge('tenant');
                        \Illuminate\Support\Facades\DB::reconnect('tenant');
                        Log::info('Zoom Callback: Using default tenant', ['tenant' => $defaultTenant, 'database' => $company->database_name]);
                    }
                } else {
                    // Fallback 2: Use first available company
                    $company = \App\Models\Company::first();
                    if ($company) {
                        \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                        \Illuminate\Support\Facades\DB::purge('tenant');
                        \Illuminate\Support\Facades\DB::reconnect('tenant');
                        Log::info('Zoom Callback: Using first available tenant', ['tenant' => $company->identifier, 'database' => $company->database_name]);
                    } else {
                        Log::error('Zoom Callback: No tenant available');
                        return response()->json(['error' => 'No tenant configuration found'], 500);
                    }
                }
            }


            /**
             * Exchange Code for Token
             */
            $clientId = config('services.zoom.client_id');
            $clientSecret = config('services.zoom.client_secret');
            $redirectUri = config('services.zoom.redirect_uri');

            $tokenResponse = Http::asForm()
                ->withBasicAuth($clientId, $clientSecret)
                ->post('https://zoom.us/oauth/token', [
                    'grant_type' => 'authorization_code',
                    'code' => $code,
                    'redirect_uri' => $redirectUri,
                ]);

            if ($tokenResponse->failed()) {
                Log::error('Zoom Auth Error', ['response' => $tokenResponse->json()]);
                return response()->json(['error' => 'Failed to retrieve access token'], 400);
            }

            $tokenData = $tokenResponse->json();

            /**
             * Get Zoom User Info
             */
            $userResponse = Http::withToken($tokenData['access_token'])
                ->get('https://api.zoom.us/v2/users/me');

            $email = $userResponse->successful()
                ? ($userResponse->json()['email'] ?? 'Unknown')
                : 'Unknown';

            /**
             * Token Payload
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
                $existing = Integration::where('provider', 'zoom')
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
                    'provider'  => 'zoom',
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
                    'message' => 'Zoom connected successfully',
                    'email'   => $email,
                ]);
            }

            $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            return redirect("{$frontendUrl}/details/params?integration=zoom&status=success");

        } catch (\Exception $e) {
            Log::error('Zoom Callback Exception', ['message' => $e->getMessage()]);
            return response()->json(['error' => 'Internal Server Error'], 500);
        }
    }

    /**
     * Create Zoom Meeting
     */
    public function createMeeting(Request $request)
    {
        $request->validate([
            'topic'      => 'required|string',
            'start_time' => 'required|date',
            'duration'   => 'required|integer|min:1', // Duration in minutes
            'timezone'   => 'nullable|string',
            'agenda'     => 'nullable|string',
        ]);

        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Zoom not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);

            $accessToken  = $data['access_token'];
            $refreshToken = $data['refresh_token'] ?? null;
            $created      = $data['created'];
            $expiresIn    = $data['expires_in'];

            /**
             * Refresh Token if Expired
             */
            if (time() >= ($created + $expiresIn - 60)) {
                if (!$refreshToken) {
                    return response()->json(['error' => 'Token expired'], 401);
                }

                $clientId = config('services.zoom.client_id');
                $clientSecret = config('services.zoom.client_secret');

                $refreshResponse = Http::asForm()
                    ->withBasicAuth($clientId, $clientSecret)
                    ->post('https://zoom.us/oauth/token', [
                        'grant_type' => 'refresh_token',
                        'refresh_token' => $refreshToken,
                    ]);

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
             * Create Zoom Meeting
             */
            $meetingPayload = [
                'topic' => $request->topic,
                'type' => 2, // Scheduled meeting
                'start_time' => Carbon::parse($request->start_time)->toIso8601String(),
                'duration' => $request->duration,
                'timezone' => $request->timezone ?? 'UTC',
                'agenda' => $request->agenda ?? '',
                'settings' => [
                    'host_video' => true,
                    'participant_video' => true,
                    'join_before_host' => false,
                    'mute_upon_entry' => true,
                    'watermark' => false,
                    'audio' => 'both',
                    'auto_recording' => 'none',
                ],
            ];

            $meetingResponse = Http::withToken($accessToken)
                ->post('https://api.zoom.us/v2/users/me/meetings', $meetingPayload);

            if ($meetingResponse->failed()) {
                Log::error('Zoom Create Meeting Error', ['body' => $meetingResponse->body()]);
                return response()->json(['error' => 'Failed to create meeting'], 500);
            }

            $meeting = $meetingResponse->json();

            return response()->json([
                'message'    => 'Zoom meeting created successfully',
                'join_url'   => $meeting['join_url'],
                'meeting_id' => $meeting['id'],
                'password'   => $meeting['password'] ?? null,
                'start_url'  => $meeting['start_url'],
            ]);

        } catch (\Exception $e) {
            Log::error('Create Zoom Meeting Failed', ['message' => $e->getMessage()]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Get Zoom Connection Status
     */
    public function status()
    {
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json([
                'connected' => false,
                'message' => 'Zoom not connected'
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
     * Disconnect Zoom
     */
    public function disconnect()
    {
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Zoom not connected'], 400);
        }

        // Optionally revoke the token with Zoom
        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $data['access_token'];

            // Revoke token
            $clientId = config('services.zoom.client_id');
            $clientSecret = config('services.zoom.client_secret');

            Http::asForm()
                ->withBasicAuth($clientId, $clientSecret)
                ->post('https://zoom.us/oauth/revoke', [
                    'token' => $accessToken,
                ]);
        } catch (\Exception $e) {
            Log::warning('Zoom token revocation failed', ['error' => $e->getMessage()]);
        }

        $integration->delete();

        return response()->json([
            'message' => 'Zoom disconnected successfully'
        ]);
    }
}
