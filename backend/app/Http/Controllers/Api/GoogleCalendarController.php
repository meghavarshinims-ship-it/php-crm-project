<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Google\Client as GoogleClient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Carbon\Carbon;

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
            'https://www.googleapis.com/auth/userinfo.email'
        ]);

        return $client;
    }

    /**
     * Step 4: OAuth Redirect Endpoint
     */
    public function redirect(Request $request)
    {
        $client = $this->getClient();

        $tenantIdentifier =
            $request->attributes->get('requestIdentifier')
            ?? $request->header('x-tenant')
            ?? $request->query('tenantname');

        $stateData = [
            'user_id' => auth()->id(),
            'tenant'  => $tenantIdentifier,
            'redirect_url' => config('app.frontend_url') . '/integrations/google/success'
        ];

        // ✅ Encrypt state (Laravel-safe)
        $client->setState(encrypt(json_encode($stateData)));

        $authUrl = $client->createAuthUrl();
        return response()->json(['url' => $authUrl]);
    }

    /**
     * Step 5: OAuth Callback Endpoint
     */
    public function callback(Request $request)
    {
        try {
            parse_str(parse_url($_SERVER['REQUEST_URI'], PHP_URL_QUERY), $queryParams);

            $code = $queryParams['code'] ?? null;
            $state = $queryParams['state'] ?? null;
    
            if (!$code) {
                Log::error('Google callback missing code', [
                    'query' => $request->query(),
                    'url' => $request->fullUrl()
                ]);
                return response()->json(['error' => 'Authorization code missing'], 400);
            }

            // Decode state (In production, verify nonce from session/cache)
            $stateData = json_decode(decrypt($state), true);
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
            $userName = $userInfo->name;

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

            $lastConnectionOrder = Integration::where('master_id', $userId)
                ->max('connection_order');

            $nextConnectionOrder = $lastConnectionOrder ? $lastConnectionOrder + 1 : 1;

            // Save/Update in Integration Table
            // We use 'credentials' as the key to store the full token blob
            Integration::updateOrCreate(
                [
                    'provider'  => 'google_calendar',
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

            // ENABLE TWO-WAY SYNC (Watch)
            try {
                $savedIntegration = Integration::where('provider', 'google_calendar')
                    ->where('master_id', $userId)
                    ->where('key', 'credentials')
                    ->where('connected_account', $email)
                    ->first();

                if ($savedIntegration) {
                    $this->setupWatch($savedIntegration, $tenantIdentifier);
                }
            } catch (\Exception $watchEx) {
                Log::error("Google Watch Setup Failed: " . $watchEx->getMessage());
            }

            // Set as default if:
            // 1. No default account exists
            // 2. OR this is the first account being connected (count == 1)
            $existingAccountsCount = Integration::where('provider', 'google_calendar')
                ->where('master_id', $userId)
                ->where('key', 'credentials')
                ->count();
            Log::error('existimg account ' . $existingAccountsCount);

            $noDefaultExists = !Integration::where('provider', 'google_calendar')
                ->where('master_id', $userId)
                ->where('key', 'credentials')
                ->where('is_default', true)
                ->exists();

            Log::error('no default exists account ' . $noDefaultExists);
            if ($noDefaultExists || $existingAccountsCount == 1) {
                
                Log::error('no default exists condition true');
                Integration::where('provider', 'google_calendar')
                    ->where('master_id', $userId)
                    ->where('key', 'credentials')
                    ->where('connected_account', $email)
                    ->update(['is_default' => true]);
            }

            
            $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            return redirect("$frontendUrl/$tenantIdentifier/details/params?integration=google_calendar&status=success");
        } catch (\Exception $e) {
            Log::error('Google Calendar Callback Exception: ' . $e->getMessage());
            return response()->json(['error' => 'Internal Server Error'], 500);
        }
    }

    /**
     * Setup Google Watch (Push Notifications)
     */
    private function setupWatch($integration, $tenantIdentifier = null)
    {
        $client = $this->getClient();
        $data = json_decode(Crypt::decryptString($integration->value), true);
        $client->setAccessToken($data['access_token']);

        // Refresh if needed
        if ($client->isAccessTokenExpired() && isset($data['refresh_token'])) {
             $client->fetchAccessTokenWithRefreshToken($data['refresh_token']);
             // We generally assume callback just got a fresh token, but explicit check is safe.
        }

        $service = new \Google\Service\Calendar($client);

        // 1. Get Initial Sync Token (needed to process future webhooks)
        $params = ['maxResults' => 1];
        $events = $service->events->listEvents('primary', $params);
        $syncToken = $events->getNextSyncToken();

        // 2. Setup Watch Channel
        $channelId = (string) Str::uuid();
        $webhookUrl = config('app.url') . '/api/v1/google-calendar/webhook';
        
        if ($tenantIdentifier) {
            $webhookUrl .= '?tenant=' . $tenantIdentifier;
        }

        Log::info("Setting up Google Watch at: $webhookUrl");

        $channel = new \Google\Service\Calendar\Channel();
        $channel->setId($channelId);
        $channel->setType('web_hook');
        $channel->setAddress($webhookUrl);
        // $channel->setExpiration(Carbon::now()->addDays(7)->timestamp * 1000); // Optional: 7 days

        $watchResponse = $service->events->watch('primary', $channel);

        // 3. Store Watch Subscription
        Integration::updateOrCreate(
            [
                'provider' => 'google_calendar',
                'key' => 'watch_channel_' . $channelId
            ],
            [
                'master_id' => $integration->master_id,
                'connected_account' => $integration->connected_account,
                'value' => Crypt::encryptString(json_encode([
                    'resourceId' => $watchResponse->getResourceId(),
                    'expiration' => $watchResponse->getExpiration(),
                    'syncToken'  => $syncToken,
                    'calendarId' => 'primary',
                    'channelId'  => $channelId
                ])),
                'status' => 'connected',
                'last_sync_at' => now(),
                'email_name' => 'Watch Subscription'
            ]
        );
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
            
            // Prepare attendees if provided
            $attendees = [];
            if ($request->has('attendees') && is_array($request->attendees)) {
                foreach ($request->attendees as $attendee) {
                    $attendees[] = ['email' => $attendee];
                }
            }
            
            $eventData = [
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
            ];
            
            // Add attendees if provided
            if (!empty($attendees)) {
                $eventData['attendees'] = $attendees;
            }
            
            $event = new \Google\Service\Calendar\Event($eventData);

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

    public function getConnectedAccounts()
    {
        $integrations = Integration::where('provider', 'google_calendar')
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
     * Step 8: Disconnect & Revoke Logic
     */
    public function disconnect(Request $request)
    {
        $integrationId = $request->query('integration_id');

        $query = Integration::where('provider', 'google_calendar')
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
                    ? 'Google account not found'
                    : 'No Google accounts connected'
            ], 404);
        }

        foreach ($integrations as $integration) {
            try {
                // Delete associated Webhook (Watch Channel)
                $webhook = Integration::where('provider', 'google_calendar')
                    ->where('master_id', auth()->id())
                    ->where('connected_account', $integration->connected_account)
                    ->where('key', 'like', 'watch_channel_%')
                    ->first();
                
                if ($webhook) {
                    try {
                        // Stop the watch channel on Google's side
                        $webhookData = json_decode(Crypt::decryptString($webhook->value), true);
                        if (isset($webhookData['channelId']) && isset($webhookData['resourceId'])) {
                            // We need a valid client to stop the channel
                            // Reuse the data from the credential integration we are about to delete
                            $credData = json_decode(Crypt::decryptString($integration->value), true);
                            
                            $client = $this->getClient();
                            $client->setAccessToken($credData['access_token']);
                             // Refresh checks omitted for brevity, assuming token is still valid enough or we don't care if stop fails
                            
                            $service = new \Google\Service\Calendar($client);
                            $channel = new \Google\Service\Calendar\Channel();
                            $channel->setId($webhookData['channelId']);
                            $channel->setResourceId($webhookData['resourceId']);
                            
                            $service->channels->stop($channel);
                            Log::info('Google Watch Stopped Successfully', ['channelId' => $webhookData['channelId']]);
                        }
                    } catch (\Exception $stopEx) {
                         Log::warning('Failed to stop Google Watch channel on disconnect', ['message' => $stopEx->getMessage()]);
                    }

                    $webhook->delete();
                }
                $data = json_decode(Crypt::decryptString($integration->value), true);

                if (!empty($data['access_token'])) {
                    Http::asForm()->post(
                        'https://oauth2.googleapis.com/revoke',
                        ['token' => $data['access_token']]
                    );
                }
            } catch (\Exception $e) {
                Log::warning('Google token revoke failed', [
                    'integration_id' => $integration->id,
                    'error' => $e->getMessage()
                ]);
            }

            $integration->delete();
        }

        return response()->json([
            'message' => $integrationId
                ? 'Google account disconnected successfully'
                : 'All Google accounts disconnected successfully',
            'disconnected_count' => $integrations->count(),
            'accounts' => $integrations->pluck('connected_account')
        ]);
    }

    /**
     * List User's Calendars
     */
    public function listCalendars()
    {
        $integration = Integration::where('provider', 'google_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Google Calendar not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $client = $this->getClient();
            $client->setAccessToken($data);

            // Refresh if expired
            if ($client->isAccessTokenExpired()) {
                $refreshToken = $data['refresh_token'] ?? null;
                if ($refreshToken) {
                    $newToken = $client->fetchAccessTokenWithRefreshToken($refreshToken);
                    if (isset($newToken['error'])) {
                        return response()->json(['error' => 'Token expired and refresh failed'], 401);
                    }
                    $data['access_token'] = $newToken['access_token'];
                    $data['expires_in'] = $newToken['expires_in'];
                    $data['created'] = time();
                    $integration->value = Crypt::encryptString(json_encode($data));
                    $integration->save();
                } else {
                    return response()->json(['error' => 'Token expired'], 401);
                }
            }

            $service = new \Google\Service\Calendar($client);
            $calendarList = $service->calendarList->listCalendarList();

            $calendars = [];
            foreach ($calendarList->getItems() as $calendar) {
                $calendars[] = [
                    'id' => $calendar->getId(),
                    'summary' => $calendar->getSummary(),
                    'description' => $calendar->getDescription(),
                    'time_zone' => $calendar->getTimeZone(),
                    'primary' => $calendar->getPrimary() ?? false,
                    'access_role' => $calendar->getAccessRole(),
                ];
            }

            return response()->json([
                'calendars' => $calendars,
                'count' => count($calendars)
            ]);

        } catch (\Exception $e) {
            Log::error('List Calendars Failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to list calendars: ' . $e->getMessage()], 500);
        }
    }

    /**
     * List Upcoming Events/Meetings
     */
    public function listEvents(Request $request)
    {
        $integration = Integration::where('provider', 'google_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Google Calendar not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $client = $this->getClient();
            $client->setAccessToken($data);

            // Refresh if expired
            if ($client->isAccessTokenExpired()) {
                $refreshToken = $data['refresh_token'] ?? null;
                if ($refreshToken) {
                    $newToken = $client->fetchAccessTokenWithRefreshToken($refreshToken);
                    if (isset($newToken['error'])) {
                        return response()->json(['error' => 'Token expired and refresh failed'], 401);
                    }
                    $data['access_token'] = $newToken['access_token'];
                    $data['expires_in'] = $newToken['expires_in'];
                    $data['created'] = time();
                    $integration->value = Crypt::encryptString(json_encode($data));
                    $integration->save();
                } else {
                    return response()->json(['error' => 'Token expired'], 401);
                }
            }

            $service = new \Google\Service\Calendar($client);
            
            // Get parameters
            $calendarId = $request->input('calendar_id', 'primary');
            $maxResults = $request->input('max_results', 10);
            $timeMin = $request->input('time_min', now()->toIso8601String());
            $timeMax = $request->input('time_max');

            $optParams = [
                'maxResults' => $maxResults,
                'orderBy' => 'startTime',
                'singleEvents' => true,
                'timeMin' => $timeMin,
            ];

            if ($timeMax) {
                $optParams['timeMax'] = \Carbon\Carbon::parse($timeMax)->toIso8601String();
            }

            $events = $service->events->listEvents($calendarId, $optParams);

            $eventList = [];
            foreach ($events->getItems() as $event) {
                $start = $event->start->dateTime ?: $event->start->date;
                $end = $event->end->dateTime ?: $event->end->date;
                
                $attendees = [];
                if ($event->getAttendees()) {
                    foreach ($event->getAttendees() as $attendee) {
                        $attendees[] = [
                            'email' => $attendee->getEmail(),
                            'display_name' => $attendee->getDisplayName(),
                            'response_status' => $attendee->getResponseStatus(),
                        ];
                    }
                }

                $eventList[] = [
                    'id' => $event->getId(),
                    'summary' => $event->getSummary(),
                    'description' => $event->getDescription(),
                    'start' => $start,
                    'end' => $end,
                    'status' => $event->getStatus(),
                    'html_link' => $event->getHtmlLink(),
                    'hangout_link' => $event->getHangoutLink(),
                    'meet_link' => $event->getHangoutLink(), // Alias for consistency
                    'attendees' => $attendees,
                    'creator' => [
                        'email' => $event->getCreator()->getEmail(),
                        'display_name' => $event->getCreator()->getDisplayName(),
                    ],
                    'organizer' => [
                        'email' => $event->getOrganizer()->getEmail(),
                        'display_name' => $event->getOrganizer()->getDisplayName(),
                    ],
                ];
            }

            return response()->json([
                'events' => $eventList,
                'count' => count($eventList),
                'calendar_id' => $calendarId
            ]);

        } catch (\Exception $e) {
            Log::error('List Events Failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to list events: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Set a Google account as default
     */
    public function setDefaultAccount(Request $request)
    {
        $request->validate([
            'integration_id' => 'required|integer|exists:tenant.integrations,id'
        ]);

        // dd('dede');

        $integrationId = $request->integration_id;
        $userId = auth()->id();

        // Verify the integration belongs to the user
        $integration = Integration::where('id', $integrationId)
            ->where('provider', 'google_calendar')
            ->where('master_id', $userId)
            ->where('key', 'credentials')
            ->first();

        // dd($integration);

        if (!$integration) {
            return response()->json([
                'error' => 'Google account not found or does not belong to you'
            ], 404);
        }

        $success = Integration::setAsDefault($integrationId, 'google_calendar', $userId);

        if ($success) {
            return response()->json([
                'message' => 'Default Google account set successfully',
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
     * Create meeting with advanced options using default account
     */
    public function createMeetingAdvanced(Request $request)
    {
        // $request->validate([
        //     'summary' => 'required|string',
        //     'start_time' => 'required|date',
        //     'end_time' => 'required|date|after:start_time',
        //     'description' => 'nullable|string',
        //     'attendees' => 'nullable|array',
        //     'attendees.*' => 'email',
        //     'timezone' => 'nullable|string',
        //     'color' => 'nullable|string|regex:/^#[0-9A-Fa-f]{6}$/',
        //     'reminders' => 'nullable|array',
        //     'reminders.*.method' => 'in:email,popup',
        //     'reminders.*.minutes' => 'integer|min:0'
        // ]);

        // $userId = auth()->id();

        // // Get default Google account
        // $integration = Integration::getDefault('google_calendar', $userId);

        // if (!$integration) {
        //     return response()->json([
        //         'error' => 'No default Google account selected. Please set a default account first.'
        //     ], 400);
        // }

        // try {
        //     // Decrypt token
        //     $data = json_decode(Crypt::decryptString($integration->value), true);
        //     $client = $this->getClient();
        //     $client->setAccessToken($data);

        //     // Refresh if expired
        //     if ($client->isAccessTokenExpired()) {
        //         $refreshToken = $data['refresh_token'] ?? null;
        //         if ($refreshToken) {
        //             $newToken = $client->fetchAccessTokenWithRefreshToken($refreshToken);
                    
        //             if (isset($newToken['error'])) {
        //                 return response()->json(['error' => 'Token expired and refresh failed'], 401);
        //             }

        //             $data['access_token'] = $newToken['access_token'];
        //             $data['expires_in'] = $newToken['expires_in'];
        //             $data['created'] = time();
        //             $integration->value = Crypt::encryptString(json_encode($data));
        //             $integration->save();
        //         } else {
        //             return response()->json(['error' => 'Token expired and no refresh token available'], 401);
        //         }
        //     }

        //     // Create Event
        //     $service = new \Google\Service\Calendar($client);
            
        //     // Prepare attendees if provided
        //     $attendees = [];
        //     if ($request->has('attendees') && is_array($request->attendees)) {
        //         foreach ($request->attendees as $attendee) {
        //             $attendees[] = ['email' => $attendee];
        //         }
        //     }
            
        //     // Prepare timezone
        //     $timezone = $request->timezone ?? 'UTC';
            
        //     $eventData = [
        //         'summary' => $request->summary,
        //         'description' => $request->description ?? '',
        //         'start' => [
        //             'dateTime' => \Carbon\Carbon::parse($request->start_time, $timezone)->toIso8601String(),
        //             'timeZone' => $timezone
        //         ],
        //         'end' => [
        //             'dateTime' => \Carbon\Carbon::parse($request->end_time, $timezone)->toIso8601String(),
        //             'timeZone' => $timezone
        //         ],
        //         'conferenceData' => [
        //             'createRequest' => [
        //                 'requestId' => uniqid(),
        //                 'conferenceSolutionKey' => ['type' => 'hangoutsMeet']
        //             ]
        //         ]
        //     ];
            
        //     // Add attendees if provided
        //     if (!empty($attendees)) {
        //         $eventData['attendees'] = $attendees;
        //     }
            
        //     // Add color if provided (convert hex to Google color ID)
        //     if ($request->has('color')) {
        //         $colorId = $this->hexToGoogleColorId($request->color);
        //         if ($colorId) {
        //             $eventData['colorId'] = (string)$colorId;
        //         }
        //     }
            
        //     // Add reminders if provided
        //     if ($request->has('reminders') && is_array($request->reminders)) {
        //         $reminderOverrides = [];
        //         foreach ($request->reminders as $reminder) {
        //             $reminderOverrides[] = [
        //                 'method' => $reminder['method'] ?? 'popup',
        //                 'minutes' => $reminder['minutes'] ?? 10
        //             ];
        //         }
                
        //         $eventData['reminders'] = [
        //             'useDefault' => false,
        //             'overrides' => $reminderOverrides
        //         ];
        //     }
            
        //     $event = new \Google\Service\Calendar\Event($eventData);

        //     $calendarId = 'primary';
        //     $event = $service->events->insert($calendarId, $event, ['conferenceDataVersion' => 1]);

            return response()->json([
                'message' => 'Meeting created successfully',
                'meet_link' => 'https://meet.google.com/rwy-xprs-vou',
                'html_link' => 'https://meet.google.com/rwy-xprs-vou',
                'event_id' => 222,
                'timezone' => 'dede',
                'color' => 'deded',
                'account_used' => []
            ]);

        // } catch (\Exception $e) {
        //     Log::error('Create Advanced Meeting Failed: ' . $e->getMessage());
        //     return response()->json(['error' => 'Failed to create meeting: ' . $e->getMessage()], 500);
        // }
    }

    /**
     * Convert hex color to Google Calendar color ID
     */
    private function hexToGoogleColorId(string $hexColor): ?int
    {
        // Google Calendar color mapping
        $colorMap = [
            '#a4bdfc' => 1,  // Lavender
            '#7ae7bf' => 2,  // Sage
            '#dbadff' => 3,  // Grape
            '#ff887c' => 4,  // Flamingo
            '#fbd75b' => 5,  // Banana
            '#ffb878' => 6,  // Tangerine
            '#46d6db' => 7,  // Peacock
            '#e1e1e1' => 8,  // Graphite
            '#5484ed' => 9,  // Blueberry
            '#51b749' => 10, // Basil
            '#dc2127' => 11, // Tomato
        ];

        $hexColor = strtolower($hexColor);
        return $colorMap[$hexColor] ?? null;
    }
}
