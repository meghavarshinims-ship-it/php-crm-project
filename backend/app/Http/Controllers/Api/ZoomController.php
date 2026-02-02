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
        $stateData = [
            'user_id' => auth()->id(),
            'tenant'  => $tenantIdentifier,
            'redirect_url' => config('app.frontend_url') . '/integrations/zoom/success'
        ];

        $state = encrypt(json_encode($stateData));

        $authUrl = "https://zoom.us/oauth/authorize"
            . "?response_type=code"
            . "&client_id={$clientId}"
            . "&redirect_uri=" . urlencode($redirectUri)
            . "&prompt=login"
            . "&state={$state}";

        return response()->json(['url' => $authUrl]);
    }

    /**
     * Step 2: OAuth Callback Endpoint
     */
    public function callback(Request $request)
    {
        Log::info('Zoom Callback Hit', ['params' => $request->all()]);
        try {
            $code  = $request->input('code');
            $state = $request->input('state');

            if (!$code || !$state) {
                Log::error('Zoom Callback: Authorization data missing', ['code' => $code, 'state' => $state]);
                return response()->json(['error' => 'Authorization data missing'], 400);
            }

            // Decode state to get user_id and tenant
            try {
                $decryptedState = decrypt($state);
                Log::info('Zoom Callback: Decrypted State Raw', ['data' => $decryptedState]);
                $stateData = json_decode($decryptedState, true);
            } catch (\Exception $e) {
                Log::error('Zoom Callback: Invalid state parameter', ['error' => $e->getMessage()]);
                return response()->json(['error' => 'Invalid state parameter'], 400);
            }

            $userId    = $stateData['user_id'] ?? null;
            $tenantIdentifier = $stateData['tenant'] ?? null;

            Log::info('Zoom Callback: State Data', ['user_id' => $userId, 'tenant' => $tenantIdentifier]);

            if (!$userId) {
                Log::error('Zoom Callback: User context missing in state');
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

            Log::info('Zoom Callback: Requesting Token', ['redirect_uri' => $redirectUri]);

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
            Log::info('Zoom Callback: Token Retrieved Successfully');

            /**
             * Get Zoom User Info
             */
            $userResponse = Http::withToken($tokenData['access_token'])
                ->get('https://api.zoom.us/v2/users/me');

            if ($userResponse->failed()) {
                 Log::error('Zoom Callback: Failed to fetch user info', ['error' => $userResponse->body()]);
            }

            $email = $userResponse->successful()
                ? ($userResponse->json()['email'] ?? 'Unknown')
                : 'Unknown';
            
            $userName = $userResponse->successful()
                ? ($userResponse->json()['first_name'] . ' ' . $userResponse->json()['last_name'])
                : 'Zoom User';

            Log::info('Zoom Callback: User Info Fetched', ['email' => $email, 'name' => $userName]);

            /**
             * Token Payload
             */
            $payload = [
                'access_token'  => $tokenData['access_token'],
                'refresh_token' => $tokenData['refresh_token'] ?? null,
                'expires_in'    => $tokenData['expires_in'],
                'created'       => time(),
            ];

            // Determine Connection Order
            $lastConnectionOrder = Integration::where('master_id', $userId)
                ->max('connection_order');

            $nextConnectionOrder = $lastConnectionOrder ? $lastConnectionOrder + 1 : 1;

            /**
             * Save / Update Integration (support multiple accounts)
             */
            $integration = Integration::updateOrCreate(
                [
                    'provider'  => 'zoom',
                    'key'       => 'credentials',
                    'master_id' => $userId,
                    'connected_account' => $email
                ],
                [
                    'value'             => Crypt::encryptString(json_encode($payload)),
                    'connected_account' => $email,
                    'email_name'        => $userName,
                    'connection_order'  => $nextConnectionOrder,
                    'status'            => 'connected',
                    'last_sync_at'      => now(),
                    'connected_at'      => now(),
                ]
            );

            Log::info('Zoom Callback: Integration Saved', ['id' => $integration->id]);

            // Set as default if no default account exists
            if (!Integration::where('provider', 'zoom')
                    ->where('master_id', $userId)
                    ->where('is_default', true)
                    ->exists()
            ) {
                Integration::where('provider', 'zoom')
                    ->where('master_id', $userId)
                    ->where('connected_account', $email)
                    ->update(['is_default' => true]);
                Log::info('Zoom Callback: Set as default account');
            }

            if ($request->wantsJson()) {
                return response()->json([
                    'message' => 'Zoom connected successfully',
                    'email'   => $email,
                ]);
            }
            return response()->json([
                    'message' => 'Zoom connected successfully',
                    'email'   => $email,
                ]);


            

            // $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            // return redirect("{$frontendUrl}/{$tenantIdentifier}/integrations");

        } catch (\Exception $e) {
            Log::error('Zoom Callback Exception', ['message' => $e->getMessage(), 'trace' => $e->getTraceAsString()]);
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

        // Get default Zoom account
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            // Fallback to first account if no default
            $integration = Integration::where('provider', 'zoom')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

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
     * Update Zoom Meeting
     */
    public function updateMeeting(Request $request, $meetingId)
    {
        $request->validate([
            'topic'      => 'nullable|string',
            'start_time' => 'nullable|date',
            'duration'   => 'nullable|integer|min:1',
            'timezone'   => 'nullable|string',
            'agenda'     => 'nullable|string',
        ]);

        // Get default Zoom account
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            $integration = Integration::where('provider', 'zoom')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return response()->json(['error' => 'Zoom not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshTokenIfNeeded($integration, $data);

            $updatePayload = [];
            
            if ($request->has('topic')) {
                $updatePayload['topic'] = $request->topic;
            }
            if ($request->has('start_time')) {
                $updatePayload['start_time'] = Carbon::parse($request->start_time)->toIso8601String();
            }
            if ($request->has('duration')) {
                $updatePayload['duration'] = $request->duration;
            }
            if ($request->has('timezone')) {
                $updatePayload['timezone'] = $request->timezone;
            }
            if ($request->has('agenda')) {
                $updatePayload['agenda'] = $request->agenda;
            }

            $updateResponse = Http::withToken($accessToken)
                ->patch("https://api.zoom.us/v2/meetings/{$meetingId}", $updatePayload);

            if ($updateResponse->failed()) {
                Log::error('Zoom Update Meeting Error', ['body' => $updateResponse->body()]);
                return response()->json(['error' => 'Failed to update meeting'], 500);
            }

            return response()->json([
                'message' => 'Zoom meeting updated successfully',
            ]);

        } catch (\Exception $e) {
            Log::error('Update Zoom Meeting Failed', ['message' => $e->getMessage()]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete Zoom Meeting
     */
    public function deleteMeeting($meetingId)
    {
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            $integration = Integration::where('provider', 'zoom')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return response()->json(['error' => 'Zoom not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshTokenIfNeeded($integration, $data);

            $deleteResponse = Http::withToken($accessToken)
                ->delete("https://api.zoom.us/v2/meetings/{$meetingId}");

            if ($deleteResponse->failed()) {
                Log::error('Zoom Delete Meeting Error', ['body' => $deleteResponse->body()]);
                return response()->json(['error' => 'Failed to delete meeting'], 500);
            }

            return response()->json([
                'message' => 'Zoom meeting deleted successfully',
            ]);

        } catch (\Exception $e) {
            Log::error('Delete Zoom Meeting Failed', ['message' => $e->getMessage()]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Helper: Refresh token if needed
     */
    private function refreshTokenIfNeeded($integration, &$data)
    {
        $accessToken  = $data['access_token'];
        $refreshToken = $data['refresh_token'] ?? null;
        $created      = $data['created'];
        $expiresIn    = $data['expires_in'];

        if (time() >= ($created + $expiresIn - 60)) {
            if (!$refreshToken) {
                throw new \Exception('Token expired and no refresh token available');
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
                throw new \Exception('Token refresh failed');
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

        return $accessToken;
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
     * Get Connected Accounts
     */
    public function getConnectedAccounts()
    {
        $integrations = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->orderBy('connection_order', 'asc')
            ->get();

        $accounts = $integrations->map(function ($integration) {
            return [
                'id' => $integration->id,
                'email' => $integration->connected_account,
                'name' => $integration->email_name,
                'connected_at' => $integration->connected_at,
                'last_sync_at' => $integration->last_sync_at,
                'is_default' => (bool)$integration->is_default,
            ];
        });

        return response()->json([
            'accounts' => $accounts,
            'count' => $accounts->count(),
            'default_account' => $accounts->firstWhere('is_default', true)
        ]);
    }

    /**
     * Set Default Account
     */
    public function setDefaultAccount(Request $request)
    {
        $request->validate([
            'integration_id' => 'required|integer|exists:tenant.integrations,id'
        ]);

        $integrationId = $request->integration_id;
        $userId = auth()->id();

        // Verify the integration belongs to the user
        $integration = Integration::where('id', $integrationId)
            ->where('provider', 'zoom')
            ->where('master_id', $userId)
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json([
                'error' => 'Zoom account not found or does not belong to you'
            ], 404);
        }

        $success = Integration::setAsDefault($integrationId, 'zoom', $userId);

        if ($success) {
            return response()->json([
                'message' => 'Default Zoom account set successfully',
                'account' => [
                    'id' => $integration->id,
                    'email' => $integration->connected_account,
                    'name' => $integration->email_name,
                    'is_default' => true
                ]
            ]);
        }

        return response()->json([
            'error' => 'Failed to set default account'
        ], 500);
    }

    /**
     * Disconnect Zoom Account(s)
     */
    public function disconnect(Request $request)
    {
        $integrationId = $request->query('integration_id');

        $query = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials');

        // If integration_id is provided → single account
        if ($integrationId) {
            $query->where('id', $integrationId);
        }

        $integrations = $query->get();

        if ($integrations->isEmpty()) {
            return response()->json([
                'message' => $integrationId
                    ? 'Zoom account not found'
                    : 'No Zoom accounts connected'
            ], 404);
        }

        foreach ($integrations as $integration) {
            try {
                $data = json_decode(Crypt::decryptString($integration->value), true);

                if (!empty($data['access_token'])) {
                    $clientId = config('services.zoom.client_id');
                    $clientSecret = config('services.zoom.client_secret');

                    Http::asForm()
                        ->withBasicAuth($clientId, $clientSecret)
                        ->post('https://zoom.us/oauth/revoke', [
                            'token' => $data['access_token'],
                        ]);
                }
            } catch (\Exception $e) {
                Log::warning('Zoom token revoke failed', [
                    'integration_id' => $integration->id,
                    'error' => $e->getMessage()
                ]);
            }

            $integration->delete();
        }

        return response()->json([
            'message' => $integrationId
                ? 'Zoom account disconnected successfully'
                : 'All Zoom accounts disconnected successfully',
            'disconnected_count' => $integrations->count(),
            'accounts' => $integrations->pluck('connected_account')
        ]);
    }
}
