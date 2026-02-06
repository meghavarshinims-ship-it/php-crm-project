<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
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
            . "&prompt=select_account"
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

            $userData = $userResponse->json();
            $email = $userResponse->successful()
                ? ($userData['mail'] ?? $userData['userPrincipalName'] ?? 'Unknown')
                : 'Unknown';
            
            $userName = $userResponse->successful()
                 ? trim(($userData['displayName'] ?? '') . ' ' . ($userData['surname'] ?? ''))
                 : 'Outlook User';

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
                    ->where('connected_account', $email)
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
            
             // Determine Connection Order
            $lastConnectionOrder = Integration::where('master_id', $userId)
                ->max('connection_order');

            $nextConnectionOrder = $lastConnectionOrder ? $lastConnectionOrder + 1 : 1;

            /**
             * Save / Update Integration
             */
            $integration = Integration::updateOrCreate(
                [
                    'provider'  => 'outlook_calendar',
                    'key'       => 'credentials',
                    'master_id' => $userId,
                    'connected_account' => $email,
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

            // ENABLE TWO-WAY SYNC (Webhook Subscription)
            try {
                $savedIntegration = Integration::where('provider', 'outlook_calendar')
                    ->where('master_id', $userId)
                    ->where('key', 'credentials')
                    ->where('connected_account', $email)
                    ->first();

                if ($savedIntegration) {
                    $this->setupSubscription($savedIntegration, $tenantIdentifier);
                }
            } catch (\Exception $subEx) {
                 Log::error("Outlook Subscription Setup Failed: " . $subEx->getMessage());
            }

            // Set as default if no default account exists
            if (!Integration::where('provider', 'outlook_calendar')
                    ->where('master_id', $userId)
                    ->where('is_default', true)
                    ->exists()
            ) {
                Integration::where('provider', 'outlook_calendar')
                    ->where('master_id', $userId)
                    ->where('connected_account', $email)
                    ->update(['is_default' => true]);
            }

            $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            return redirect("{$frontendUrl}/$tenantIdentifier/details/params?integration=outlook_calendar&status=success");

        } catch (\Exception $e) {
            Log::error('Outlook Callback Exception', ['message' => $e->getMessage()]);
            return response()->json(['error' => 'Internal Server Error'], 500);
        }
    }

    /**
     * Setup Outlook Subscription (Webhook)
     */
    private function setupSubscription($integration, $tenantIdentifier = null)
    {
        $data = json_decode(Crypt::decryptString($integration->value), true);
        $accessToken = $this->refreshTokenIfNeeded($integration, $data);

        $webhookUrl = config('app.url') . '/api/v1/outlook-calendar/webhook';
        if ($tenantIdentifier) {
            $webhookUrl .= '?tenant=' . $tenantIdentifier;
        }
        
        Log::info("Setting up Outlook Subscription at: $webhookUrl");

        // Microsoft Subscription lasts max 4230 minutes (~3 days).
        // A cron job is usually needed to renew it. 
        // For now, we subscribe on connect.
        $expiration = Carbon::now()->addMinutes(4200)->toIso8601String(); 

        $response = Http::withToken($accessToken)->post('https://graph.microsoft.com/v1.0/subscriptions', [
            'changeType' => 'created,updated,deleted',
            'notificationUrl' => $webhookUrl,
            'resource' => 'me/events',
            'expirationDateTime' => $expiration,
            'clientState' => 'secret_client_state', 
        ]);

        if ($response->failed()) {
            Log::error("Outlook Subscription Failed: " . $response->body());
            return;
        }

        $subData = $response->json();
        $subscriptionId = $subData['id'];

        // Store Subscription ID
        Integration::updateOrCreate(
            [
                'provider' => 'outlook_calendar',
                'key' => 'outlook_subscription_' . $subscriptionId
            ],
            [
                'master_id' => $integration->master_id,
                'connected_account' => $integration->connected_account,
                'value' => Crypt::encryptString(json_encode([
                    'subscriptionId' => $subscriptionId,
                    'expirationDateTime' => $subData['expirationDateTime'],
                    'resource' => 'me/events'
                ])),
                'status' => 'connected',
                'last_sync_at' => now(),
                'email_name' => 'Outlook Subscription'
            ]
        );
        
        Log::info("Outlook Subscription Registered: $subscriptionId");
    }

    /**
     * Create Microsoft Teams Meeting
     */
    /**
     * Create Microsoft Teams Meeting
     */
    public function createMeeting(Request $request)
    {
        $request->validate([
            'summary'    => 'required|string',
            'start_time' => 'required|date',
            'end_time'   => 'required|date|after:start_time',
            'description'=> 'nullable|string',
             'guest_list' => 'nullable|array',
             'account_id' => 'nullable|integer|exists:tenant.integrations,id',
        ]);

        $integration = null;

        if ($request->account_id) {
            $integration = Integration::where('id', $request->account_id)
                ->where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            // Get default Outlook account
            $integration = Integration::where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->where('is_default', true)
                ->first();
        }

        if (!$integration) {
            // Fallback to first
            $integration = Integration::where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return response()->json(['error' => 'Outlook Calendar not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshTokenIfNeeded($integration, $data);

            // Construct Attendees
             $attendees = [];
            if ($request->has('guest_list') && is_array($request->guest_list)) { 
                foreach ($request->guest_list as $guest) {
                     // Check if guest is structure or just email
                     $email = is_array($guest) ? ($guest['email'] ?? null) : $guest;
                     if ($email) {
                         $attendees[] = [
                             'emailAddress' => [
                                 'address' => $email,
                             ],
                             'type' => 'required'
                         ];
                     }
                }
            }

            /**
             * Create Outlook Event with Teams Link
             */
             $payload = [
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
             ];
             
             if ($request->has('description')) {
                 $payload['body'] = [
                     'contentType' => 'HTML',
                     'content' => $request->description
                 ];
             }
             
             if (!empty($attendees)) {
                 $payload['attendees'] = $attendees;
             }
             
             
            $eventResponse = Http::timeout(15)
                ->retry(2, 500)
                ->withToken($accessToken)
                ->post(
                'https://graph.microsoft.com/v1.0/me/events',
                $payload
            );

            if ($eventResponse->failed()) {
                Log::error('Graph Create Event Error', ['status' => $eventResponse->status(), 'body' => $eventResponse->body()]);
                return response()->json(['error' => 'Failed to create meeting: ' .  $eventResponse->body()], $eventResponse->status());
            }

            $event = $eventResponse->json();

            $joinUrl = $event['onlineMeeting']['joinUrl'] ?? null;
            $joinMeetingId = $event['onlineMeeting']['joinMeetingIdSettings']['joinMeetingId'] ?? null;
            $passcode = $event['onlineMeeting']['joinMeetingIdSettings']['passcode'] ?? null;

            // Fetch details from OnlineMeetings endpoint if missing
            if (!$joinMeetingId && $joinUrl) {
                try {
                    $meetingResponse = Http::withToken($accessToken)->get(
                        'https://graph.microsoft.com/v1.0/me/onlineMeetings',
                        ['$filter' => "JoinWebUrl eq '" . $joinUrl . "'"]
                    );

                    if ($meetingResponse->successful()) {
                        $meetingData = $meetingResponse->json();
                        if (!empty($meetingData['value'][0])) {
                            $onlineMeeting = $meetingData['value'][0];
                            $joinMeetingId = $onlineMeeting['joinMeetingIdSettings']['joinMeetingId'] ?? null;
                             $passcode = $onlineMeeting['joinMeetingIdSettings']['passcode'] ?? null;
                        }
                    }
                } catch (\Exception $ex) {
                     Log::warning('Failed to fetch OnlineMeeting details', ['error' => $ex->getMessage()]);
                }
            }

            $shortLink = null;
            if ($joinMeetingId && $passcode) {
                  $shortLink = "https://teams.microsoft.com/meet/{$joinMeetingId}?p={$passcode}";
            } elseif ($joinUrl) {
                  $shortLink = $joinUrl;
            }

            return response()->json([
                'message'   => 'Meeting created successfully',
                'meet_link' => $shortLink,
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
    /**
     * Get Connected Accounts
     */
    public function getConnectedAccounts()
    {
        $integrations = Integration::where('provider', 'outlook_calendar')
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
            ->where('provider', 'outlook_calendar')
            ->where('master_id', $userId)
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json([
                'error' => 'Outlook account not found or does not belong to you'
            ], 404);
        }

        $success = Integration::setAsDefault($integrationId, 'outlook_calendar', $userId);

        if ($success) {
            return response()->json([
                'message' => 'Default Outlook account set successfully',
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
     * Helper: Refresh token if needed
     */
    /**
     * Helper: Refresh token if needed
     */
    private function refreshTokenIfNeeded($integration, &$data)
    {
        $accessToken  = $data['access_token'];
        $refreshToken = $data['refresh_token'] ?? null;
        $created      = $data['created'] ?? 0;
        $expiresIn    = $data['expires_in'] ?? 3600;

        // Refresh if expired or about to expire (within 5 minutes)
        if (time() >= ($created + $expiresIn - 300)) {
            if (!$refreshToken) {
                // If no refresh token, we can't refresh. 
                // In Google flow, we might return error or try anyway if strictly expired.
                // Here we throw to be safe, but logging would be good.
                Log::warning('Outlook Token Expired and no refresh token', ['integration_id' => $integration->id]);
                // If strictly expired, we must fail.
                if (time() >= ($created + $expiresIn)) {
                     throw new \Exception('Token expired and no refresh token available');
                }
                return $accessToken; 
            }

            $refreshResponse = Http::timeout(10)->asForm()->post(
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
                 Log::error('Outlook Token Refresh Failed', ['body' => $refreshResponse->body()]);
                 throw new \Exception('Token refresh failed');
            }

            $newToken = $refreshResponse->json();
            
            // Should verify we got an access token
            if (!isset($newToken['access_token'])) {
                 Log::error('Outlook Token Refresh malformed response', $newToken);
                 throw new \Exception('Token refresh failed - no access token');
            }

            $data['access_token'] = $newToken['access_token'];
            $data['expires_in']   = $newToken['expires_in'];
            $data['created']      = time();
            // Important: Graph API can rotate refresh tokens.
            if (isset($newToken['refresh_token'])) {
                $data['refresh_token'] = $newToken['refresh_token'];
            }

            $integration->update([
                'value' => Crypt::encryptString(json_encode($data))
            ]);

            $accessToken = $data['access_token'];
        }

        return $accessToken;
    }

    /**
     * Disconnect Outlook Calendar
     */
    public function disconnect(Request $request)
    {
        $integrationId = $request->input('integration_id');

        $query = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials');
            
        if ($integrationId) {
             $query->where('id', $integrationId);
        }

        $integrations = $query->get();

        if ($integrations->isEmpty()) {
            return response()->json([
                'message' => $integrationId ? 'Outlook account not found or does not belong to you' : 'Outlook Calendar not connected'
            ], 404); // Or 400
        }

        foreach($integrations as $integration) {
            $integration->delete();
        }

        return response()->json([
            'message' => 'Outlook Calendar disconnected successfully'
        ]);
    }
    
    /**
     * Update Microsoft Teams Meeting
     */
    public function updateMeeting(Request $request, $meetingId)
    {
        $request->validate([
            'summary'    => 'nullable|string',
            'start_time' => 'nullable|date',
            'end_time'   => 'nullable|date|after:start_time',
            'description'=> 'nullable|string',
        ]);
        
        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            $integration = Integration::where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return response()->json(['error' => 'Outlook Calendar not connected'], 400);
        }
        
        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshTokenIfNeeded($integration, $data);
            
            $updatePayload = [];
            if ($request->has('summary')) {
                 $updatePayload['subject'] = $request->summary;
            }
             if ($request->start_time && $request->end_time) {
                 $updatePayload['start'] = [
                        'dateTime' => Carbon::parse($request->start_time)->toIso8601String(),
                        'timeZone' => 'UTC',
                 ];
                 $updatePayload['end'] = [
                        'dateTime' => Carbon::parse($request->end_time)->toIso8601String(),
                        'timeZone' => 'UTC',
                 ];
            }
            // Description/Agenda mapping for Graph API
             if ($request->has('description')) {
                 $updatePayload['body'] = [
                     'contentType' => 'HTML',
                     'content' => $request->description
                 ];
            }

            $updateResponse = Http::withToken($accessToken)->patch(
                "https://graph.microsoft.com/v1.0/me/events/{$meetingId}",
                $updatePayload
            );

            if ($updateResponse->failed()) {
                Log::error('Outlook Update Event Error', ['body' => $updateResponse->body()]);
                return response()->json(['error' => 'Failed to update meeting'], 500);
            }

            return response()->json([
                'message' => 'Outlook meeting updated successfully',
            ]);

        } catch (\Exception $e) {
             Log::error('Outlook Update Meeting Failed', ['message' => $e->getMessage()]);
             return response()->json(['error' => $e->getMessage()], 500);
        }
    }
    
    /**
     * Delete Microsoft Teams Meeting
     */
    public function deleteMeeting($meetingId)
    {
        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            $integration = Integration::where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return response()->json(['error' => 'Outlook Calendar not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshTokenIfNeeded($integration, $data);

            $deleteResponse = Http::withToken($accessToken)->delete(
                 "https://graph.microsoft.com/v1.0/me/events/{$meetingId}"
            );

            if ($deleteResponse->failed()) {
                Log::error('Outlook Delete Event Error', ['body' => $deleteResponse->body()]);
                 // 404 means it's already gone, which is fine
                 if ($deleteResponse->status() !== 404) {
                      return response()->json(['error' => 'Failed to delete meeting'], 500);
                 }
            }

            return response()->json([
                'message' => 'Outlook meeting deleted successfully',
            ]);
            
        } catch (\Exception $e) {
            Log::error('Delete Outlook Meeting Failed', ['message' => $e->getMessage()]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
    /**
     * Shorten a given URL
     */
    public function getShortLink($longUrl)
    {
        $response = Http::withToken(env('BITLY_AUTH_TOKEN'))
            ->post('https://api-ssl.bitly.com/v4/shorten', [
                "long_url" => $longUrl,
                "domain" => "bit.ly",
            ]);

        if ($response->failed()) {
            Log::error('Bitly Shorten URL Failed', ['response' => $response->json()]);
            return $longUrl; // Return original URL on failure
        }

        return $response->json()['link'];
    }
}
