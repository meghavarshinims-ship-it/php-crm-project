<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;

class SlackMeetingController extends Controller
{
    private function getClientId()
    {
        return config('services.slack.client_id');
    }

    private function getClientSecret()
    {
        return config('services.slack.client_secret');
    }

    private function getRedirectUri()
    {
        return config('services.slack.redirect_uri');
    }

    /**
     * Step 4: OAuth Redirect Endpoint
     */
    public function redirect(Request $request)
    {
        $tenantIdentifier =
            $request->attributes->get('requestIdentifier')
            ?? $request->header('x-tenant')
            ?? $request->query('tenantname');

        $stateData = [
            'user_id' => auth()->id(),
            'tenant'  => $tenantIdentifier,
            'redirect_url' => config('app.frontend_url') . '/integrations/slack/success'
        ];

        // Encrypt state (Laravel-safe)
        $state = encrypt(json_encode($stateData));

        // Request user scopes to act on behalf of the user (like Google Calendar)
        $userScopes = 'channels:read,chat:write,users:read,users:read.email';
        $botScopes = ''; // Leave empty if no bot is configured in Slack App

        $query = http_build_query([
            'client_id' => $this->getClientId(),
            'user_scope' => $userScopes,
            'scope' => $botScopes,
            'redirect_uri' => $this->getRedirectUri(),
            'state' => $state,
        ]);

        $authUrl = "https://slack.com/oauth/v2/authorize?" . $query;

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
            try {
                $stateData = json_decode(decrypt($state), true);
            } catch (\Exception $e) {
                return response()->json(['error' => 'Invalid state parameter'], 400);
            }
            
            $userId = $stateData['user_id'];
            $tenantIdentifier = $stateData['tenant'] ?? null;

            // Reconnect to tenant database
            if ($tenantIdentifier) {
                $company = \App\Models\Company::where('identifier', $tenantIdentifier)->first();
                if ($company) {
                    \Illuminate\Support\Facades\Config::set('database.connections.tenant.database', $company->database_name);
                    \Illuminate\Support\Facades\DB::purge('tenant');
                    \Illuminate\Support\Facades\DB::reconnect('tenant');
                } else {
                    return response()->json(['error' => 'Tenant not found'], 400);
                }
            }

            // Exchange authorization code for tokens
            $response = Http::asForm()->post('https://slack.com/api/oauth.v2.access', [
                'client_id'     => $this->getClientId(),
                'client_secret' => $this->getClientSecret(),
                'code'          => $code,
                'redirect_uri'  => $this->getRedirectUri(),
            ]);

            $token = $response->json();

            if (!$response->successful() || !isset($token['ok']) || !$token['ok']) {
                Log::error('Slack Auth Error: ' . json_encode($token));
                return response()->json(['error' => 'Failed to retrieve access token: ' . ($token['error'] ?? 'Unknown error')], 400);
            }

            // Extract info
            // When requesting user_scope, the user token is inside 'authed_user'
            $accessToken = $token['authed_user']['access_token'] ?? $token['access_token'] ?? null;
            $refreshToken = $token['refresh_token'] ?? null; // Slack only returns this if token rotation is enabled
            $expiresIn = $token['expires_in'] ?? 0;
            $email = null; // Slack doesn't always return email directly in this response, might need users.info
            $slackUserId = $token['authed_user']['id'];
            
            // Fetch User Info to get Email
            $userInfoResponse = Http::withToken($accessToken)->get('https://slack.com/api/users.info', [
                'user' => $slackUserId
            ]);
            
            if ($userInfoResponse->successful() && $userInfoResponse['ok']) {
                $email = $userInfoResponse['user']['profile']['email'] ?? null;
                $userName = $userInfoResponse['user']['real_name'] ?? $userInfoResponse['user']['name'];
            } else {
                $email = "slack_user_{$slackUserId}@slack.start"; // Fallback
                $userName = "Slack User {$slackUserId}";
            }

            $payload = [
                'access_token'  => $accessToken,
                'refresh_token' => $refreshToken,
                'expires_in'    => $expiresIn,
                'created'       => time(),
                'slack_id'      => $slackUserId,
                'team_id'       => $token['team']['id'] ?? null,
                'team_name'     => $token['team']['name'] ?? null,
            ];

            // Determine Connection Order
            $lastConnectionOrder = Integration::where('master_id', $userId)
                ->max('connection_order');

            $nextConnectionOrder = $lastConnectionOrder ? $lastConnectionOrder + 1 : 1;

            // Save/Update in Integration Table
            Integration::updateOrCreate(
                [
                    'provider'  => 'slack',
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

            // Set as default if no default account exists
            if (!Integration::where('provider', 'slack')
                    ->where('master_id', $userId)
                    ->where('is_default', true)
                    ->exists()
            ) {
                Integration::where('provider', 'slack')
                    ->where('master_id', $userId)
                    ->where('connected_account', $email)
                    ->update(['is_default' => true]);
            }

            if ($request->wantsJson()) {
                return response()->json([
                    'message' => 'Slack connected successfully',
                    'email' => $email
                ]);
            }

            $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
            return redirect("$frontendUrl/$tenantIdentifier/integrations");

        } catch (\Exception $e) {
            Log::error('Slack Callback Exception: ' . $e->getMessage());
            return response()->json(['error' => 'Internal Server Error'], 500);
        }
    }

    /**
     * Create a Slack Meeting (Message/Link)
     */
    public function createMeeting(Request $request)
    {
        // Validation similar to Google Meet
        $request->validate([
            'summary' => 'required|string',
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
        ]);

        $integration = Integration::where('provider', 'slack')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json(['error' => 'Slack not connected'], 400);
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $data['access_token'];
            $slackUserId = $data['slack_id'] ?? null;
            
            // Prepare Block Kit Payload for the Meeting
            $startTime = \Carbon\Carbon::parse($request->start_time)->format('Y-m-d H:i');
            $endTime = \Carbon\Carbon::parse($request->end_time)->format('H:i');
            $summary = $request->summary;
            $description = $request->description ?? 'No description provided';
            
            $blocks = [
                [
                    "type" => "header",
                    "text" => [
                        "type" => "plain_text",
                        "text" => "📅 New Meeting Scheduled",
                        "emoji" => true
                    ]
                ],
                [
                    "type" => "section",
                    "fields" => [
                        [
                            "type" => "mrkdwn",
                            "text" => "*Summary:*\n$summary"
                        ],
                        [
                            "type" => "mrkdwn",
                            "text" => "*Time:*\n$startTime - $endTime"
                        ]
                    ]
                ],
                [
                    "type" => "section",
                    "text" => [
                        "type" => "mrkdwn",
                        "text" => "*Description:*\n$description"
                    ]
                ],
                [
                    "type" => "actions",
                    "elements" => [
                        [
                            "type" => "button",
                            "text" => [
                                "type" => "plain_text",
                                "text" => "Join / View Details",
                                "emoji" => true
                            ],
                            "url" => config('app.frontend_url') . "/dashboard", // Redirect to CRM or Video Link if available
                            "style" => "primary"
                        ]
                    ]
                ]
            ];

            // Post to the user (as a DM to themselves, or their primary channel context)
            // When using user tokens, posting to the user's ID often opens a DM with themselves.
            $channelToPost = $slackUserId; 

            $response = Http::withToken($accessToken)->post('https://slack.com/api/chat.postMessage', [
                'channel' => $channelToPost,
                'text' => "New Meeting: $summary", // Fallback text
                'blocks' => json_encode($blocks),
                'as_user' => true
            ]);
            
            $postData = $response->json();

            if (!$response->successful() || !($postData['ok'] ?? false)) {
                 // Try fallback: if we can't post to the user ID directly with user token, 
                 // sometimes we need to open a conversation first or just fail.
                 // But typically user tokens can post to their own ID.
                 throw new \Exception('Slack API Error: ' . ($postData['error'] ?? 'Unknown error'));
            }

            $ts = $postData['ts'];
            $channelId = $postData['channel'];
            
            // Get Permalink
            $permalinkResponse = Http::withToken($accessToken)->get('https://slack.com/api/chat.getPermalink', [
                'channel' => $channelId,
                'message_ts' => $ts
            ]);
            
            $permalink = $permalinkResponse->json()['permalink'] ?? "https://slack.com/archives/$channelId/p" . str_replace('.', '', $ts);

            return response()->json([
                'message' => 'Slack meeting created successfully',
                'meet_link' => $permalink, // The link to the Slack message acting as the "Meeting"
                'html_link' => $permalink,
                'event_id'  => $channelId . '_' . $ts,
                'payload_sent' => $blocks // Debug info if needed
            ]);

        } catch (\Exception $e) {
            Log::error('Create Slack Meeting Failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create meeting: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Step 7: Integration Status API
     */
    public function status()
    {
        $integration = Integration::where('provider', 'slack')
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
        $integrations = Integration::where('provider', 'slack')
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

        $query = Integration::where('provider', 'slack')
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
                    ? 'Slack account not found'
                    : 'No Slack accounts connected'
            ], 404);
        }

        foreach ($integrations as $integration) {
            try {
                $data = json_decode(Crypt::decryptString($integration->value), true);

                if (!empty($data['access_token'])) {
                    Http::asForm()->post(
                        'https://slack.com/api/auth.revoke',
                        ['token' => $data['access_token']]
                    );
                }
            } catch (\Exception $e) {
                Log::warning('Slack token revoke failed', [
                    'integration_id' => $integration->id,
                    'error' => $e->getMessage()
                ]);
            }

            $integration->delete();
        }

        return response()->json([
            'message' => $integrationId
                ? 'Slack account disconnected successfully'
                : 'All Slack accounts disconnected successfully',
            'disconnected_count' => $integrations->count(),
            'accounts' => $integrations->pluck('connected_account')
        ]);
    }

    /**
     * Set a Slack account as default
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
            ->where('provider', 'slack')
            ->where('master_id', $userId)
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return response()->json([
                'error' => 'Slack account not found or does not belong to you'
            ], 404);
        }

        $success = Integration::setAsDefault($integrationId, 'slack', $userId);

        if ($success) {
            return response()->json([
                'message' => 'Default Slack account set successfully',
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
}
