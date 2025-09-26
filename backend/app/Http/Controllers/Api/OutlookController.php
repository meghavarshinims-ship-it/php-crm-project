<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Integration;
use App\Services\TenantService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class OutlookController extends Controller
{
    public function getAuthUrl(Request $request)
    {
        $user = $request->user();
        $company = Company::first();
        $tenantIdentifier = $company->masterCompany->identifier;

        $state = base64_encode(json_encode([
            'tenant_id' => $tenantIdentifier,
            'employee_id' => $user->id,
        ]));

        $authUrl = config('services.microsoft.authority') . '/oauth2/v2.0/authorize?' . http_build_query([
            'client_id'     => config('services.microsoft.client_id'),
            'response_type' => 'code',
            'redirect_uri'  => config('services.microsoft.redirect_uri'),
            'response_mode' => 'query',
            'scope'         => config('services.microsoft.scope'),
            'state'         => $state,
        ]);

        return response()->json(['url' => $authUrl]);
    }

    public function callback(Request $request)
    {
        $code  = $request->get('code');
        $state = json_decode(base64_decode($request->get('state')), true);

        if (!$code || !$state) {
            return response()->json(['message' => 'Missing code or state'], 400);
        }

        $tenantIdentifier = $state['tenant_id'] ?? null;
        $employeeId       = $state['employee_id'] ?? null;

        // 1️⃣ Set tenant context
        $company = Company::on('mysql')->where('identifier', $tenantIdentifier)->first();

        if (!$company) {
            return response()->json(['message' => 'Tenant not found: ' . $tenantIdentifier], 404);
        }

        // Configure tenant DB connection
        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');

        try {
            DB::connection('tenant')->getPdo();
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to connect to tenant database'], 500);
        }

        // 2️⃣ Exchange authorization code for tokens
        $response = Http::asForm()->post(config('services.microsoft.authority') . '/oauth2/v2.0/token', [
            'client_id'     => config('services.microsoft.client_id'),
            'client_secret' => config('services.microsoft.client_secret'),
            'redirect_uri'  => config('services.microsoft.redirect_uri'),
            'grant_type'    => 'authorization_code',
            'code'          => $code,
        ]);

        $tokenResponse = $response->json();

        if (isset($tokenResponse['error'])) {
            return response()->json(['message' => 'Microsoft OAuth error: ' . ($tokenResponse['error_description'] ?? 'Unknown error')], 422);
        }

        if (!isset($tokenResponse['refresh_token'])) {
            return response()->json(['message' => 'Could not obtain refresh token. Make sure to approve consent.'], 422);
        }

        // 3️⃣ Save tokens in tenant DB integrations table
        Integration::on('tenant')->updateOrCreate(
            [
                'provider'   => 'outlook',
                'key'        => 'config',
                'master_id'  => $employeeId, // employee_id in tenant
            ],
            [
                'value'       => json_encode([
                    'access_token'  => $tokenResponse['access_token'],
                    'refresh_token' => $tokenResponse['refresh_token'],
                    'expires_at'    => now()->addSeconds($tokenResponse['expires_in']),
                ]),
                'connected_at' => now(),
            ]
        );

        return response()->json(['message' => 'Outlook connected successfully!']);

        //kept to redirect to our system
        // $url = env("FRONTEND_URL") . "/$tenantIdentifier/media-storage";
        //return redirect($url);
    }

    public function webhook(Request $request)
    {
        // 1. Microsoft validation handshake
        if ($request->has('validationToken')) {
            return response($request->get('validationToken'), 200)
                ->header('Content-Type', 'text/plain');
        }

        foreach ($request->value as $notification) {
            // 2. Extract tenant + employee
            [$tenantIdentifier, $employeeId] = explode('|', $notification['clientState']);

            TenantService::switchTo($tenantIdentifier);

            $integration = Integration::on('tenant')
                ->where('provider', 'outlook')
                ->where('master_id', $employeeId)
                ->first();

            if (!$integration) continue;

            $config      = json_decode($integration->value, true);
            $accessToken = $config['access_token'];

            // 3. Fetch full reply message
            $messageId = basename($notification['resource']);
            $message   = Http::withToken($accessToken)
                ->get("https://graph.microsoft.com/v1.0/me/messages/{$messageId}")
                ->json();

            // 4. Find original email log
            $parent = EmailLog::on('tenant')
                ->where('message_id', $message['inReplyTo'] ?? null)
                ->orWhere('thread_id', $message['conversationId'] ?? null)
                ->first();

            // 5. Save reply as new email log row
            EmailLog::on('tenant')->create([
                'parent_id'   => $parent?->id,
                'agent_id'    => $employeeId,
                'to_email'    => $message['toRecipients'][0]['emailAddress']['address'] ?? null,
                'from_email'  => $message['from']['emailAddress']['address'] ?? null,
                'subject'     => $message['subject'] ?? null,
                'body'        => $message['body']['content'] ?? null,
                'message_id'  => $message['internetMessageId'] ?? null,
                'thread_id'   => $message['conversationId'] ?? null,
                'in_reply_to' => $message['inReplyTo'] ?? null,
                'provider'    => 'outlook',
                'received_at' => $message['receivedDateTime'] ?? now(),
                'status'      => 'received',
            ]);
        }
    }
}
