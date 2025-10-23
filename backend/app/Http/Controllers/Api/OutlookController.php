<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company as MasterCompany;
use App\Models\Tenant\Company;
use App\Models\Tenant\Contact;
use App\Models\Tenant\EmailLog;
use Illuminate\Support\Facades\File;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Integration;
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
        
        logger("hi", [$company, $tenantIdentifier]);

        $state = base64_encode(json_encode([
            'tenant_id'   => $tenantIdentifier,
            'employee_id' => $user->id,
        ]));

        $authUrl = config('services.microsoft.authority') . '/oauth2/v2.0/authorize?' . http_build_query([
            'client_id'     => config('services.microsoft.client_id'),
            'response_type' => 'code',
            'redirect_uri'  => config('services.microsoft.redirect_uri'),
            'response_mode' => 'query',
            'scope'         => config('services.microsoft.scope'),
            'state'         => $state,
            "prompt"        => 'select_account'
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

        // 1️⃣ Switch tenant DB
        $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
        if (!$company) {
            return response()->json(['message' => 'Tenant not found: ' . $tenantIdentifier], 404);
        }

        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');

        // 2️⃣ Exchange code → tokens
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

        $accessToken = $tokenResponse['access_token'];

        // 3️⃣ Fetch employee’s Outlook email
        $me = Http::withToken($accessToken)->get("https://graph.microsoft.com/v1.0/me")->json();
        $outlookEmail = $me['mail'] ?? $me['userPrincipalName'] ?? null;

        // 4️⃣ Ensure only one subscription
        $resource = "/me/mailFolders('inbox')/messages";
        $existingSubs = Http::withToken($accessToken)->get("https://graph.microsoft.com/v1.0/subscriptions")->json();

        $subscription = collect($existingSubs['value'] ?? [])->firstWhere('resource', $resource);

        $employee = Employee::where("id", $employeeId)->first();

        if ($employee) {
            if ($employee->work_email !== $outlookEmail) {
                // return to frontend
                $frontendUrl = config('app.frontend_url');
                return redirect($frontendUrl . "/$tenantIdentifier/integrations?error=" . urlencode('email_mismatch') . '&gmail_email=' . urlencode($outlookEmail) . '&work_email=' . urlencode($employee->work_email));
            }
        }

        if (!$subscription) {
            // create new subscription
            $subscription = Http::withToken($accessToken)
                ->post("https://graph.microsoft.com/v1.0/subscriptions", [
                    'changeType'        => 'created',
                    'notificationUrl'   => route('outlook.webhook'),
                    'resource'          => $resource,
                    'expirationDateTime' => now()->addDays(3)->toIso8601String(),
                    'clientState'       => $tenantIdentifier . '|' . $employeeId,
                ])
                ->json();
        }

        // 5️⃣ Save integration
        Integration::on('tenant')->updateOrCreate(
            [
                'provider'  => 'outlook',
                'key'       => 'config',
                'master_id' => $employeeId,
            ],
            [
                'value' => json_encode([
                    'email'           => $outlookEmail,
                    'access_token'    => $tokenResponse['access_token'],
                    'refresh_token'   => $tokenResponse['refresh_token'],
                    'expires_at'      => now()->addSeconds($tokenResponse['expires_in']),
                    'subscription_id' => $subscription['id'] ?? null,
                    'subscription_exp' => $subscription['expirationDateTime'] ?? null,
                ]),
                'connected_at' => now(),
            ]
        );

        // return to frontend
        $url = env("FRONTEND_URL") . "/$tenantIdentifier/integrations";
        return redirect($url);
    }

    public function webhook(Request $request)
    {
        // 1️⃣ Microsoft validation handshake
        if ($request->has('validationToken')) {
            return response($request->get('validationToken'), 200)
                ->header('Content-Type', 'text/plain');
        }

        foreach ($request->value as $notification) {
            [$tenantIdentifier, $employeeId] = explode('|', $notification['clientState']);
            
            logger("hi from outlook webhook", [$tenantIdentifier, $employeeId]);

            // Switch tenant DB
            $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
            if (!$company) {
                continue;
            }
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            $integration = Integration::on('tenant')
                ->where('provider', 'outlook')
                ->where('master_id', $employeeId)
                ->first();

            if (!$integration) continue;

            $config      = json_decode($integration->value, true);
            $accessToken = $config['access_token'];

            // 2️⃣ Fetch full reply message
            $messageId = basename($notification['resource']);
            $response  = Http::withToken($accessToken)
                ->get("https://graph.microsoft.com/v1.0/me/messages/{$messageId}");

            // 🔄 Refresh token if expired
            if ($response->status() === 401) {
                $accessToken = EmailLog::refreshAccessToken($integration);
                $response    = Http::withToken($accessToken)
                    ->get("https://graph.microsoft.com/v1.0/me/messages/{$messageId}");
            }

            $message = $response->json();


            // 3️⃣ Identify if this is a REPLY to an email we sent
            $inReplyToId = $message['inReplyTo'] ?? null;
            $conversationId = $message['conversationId'] ?? null;

            $parent = null;

            if ($inReplyToId) {
                // ✅ First priority: match by inReplyTo (internetMessageId)
                $parent = EmailLog::where('message_id', $inReplyToId)->first();
            }

            if (!$parent && $conversationId) {
                // ✅ Second priority: match by conversationId but only SENT emails
                $parent = EmailLog::where('thread_id', $conversationId)
                    ->where('status', EmailLog::STATUS_SENT)
                    ->first();
            }

            if (!$parent) {
                // ❌ Not a reply to any email we sent — skip it
                continue;
            }

            // 4️⃣ Resolve contact_id
            $contactId = $parent?->contact_id;
            if (!$contactId && !empty($message['from']['emailAddress']['address'])) {
                $contact = Contact::where('email', $message['from']['emailAddress']['address'])
                    ->first();
                $contactId = $contact?->id;
            }


            $emailLog = EmailLog::updateOrCreate(
                [
                    'message_id' => $message['internetMessageId'] ?? null,
                    'status'     => 'received',
                ],
                [
                    'parent_id'   => $parent?->id,
                    'agent_id'    => $employeeId,
                    'contact_id'  => $contactId,
                    'to_email'    => $message['toRecipients'][0]['emailAddress']['address'] ?? null,
                    'from_email'  => $message['from']['emailAddress']['address'] ?? null,
                    'subject'     => $message['subject'] ?? null,
                    'body'        => $message['body']['content'] ?? null,
                    'thread_id'   => $message['conversationId'] ?? null,
                    'in_reply_to' => $message['inReplyTo'] ?? null,
                    'provider'    => 'outlook',
                    'received_at' => !empty($message['receivedDateTime'])
                        ? \Carbon\Carbon::parse($message['receivedDateTime'])->format('Y-m-d H:i:s')
                        : now(),
                ]
            );

            /**
             * 6️⃣ Handle attachments (new)
             * Use Microsoft Graph API to list and download attachments for the message
             */
            $attachmentsResponse = Http::withToken($accessToken)
                ->get("https://graph.microsoft.com/v1.0/me/messages/{$messageId}/attachments");

            if ($attachmentsResponse->ok()) {
                $attachments = $attachmentsResponse->json()['value'] ?? [];

                // Ensure tmp directory exists
                $tmpDir = storage_path('app/tmp');
                if (!File::exists($tmpDir)) {
                    File::makeDirectory($tmpDir, 0755, true);
                }

                foreach ($attachments as $attachment) {
                    if (
                        isset($attachment['@odata.type']) &&
                        $attachment['@odata.type'] === '#microsoft.graph.fileAttachment'
                    ) {

                        $fileName = $attachment['name'];
                        $fileContent = base64_decode($attachment['contentBytes']);
                        $tempPath = $tmpDir . '/' . uniqid() . '_' . $fileName;

                        file_put_contents($tempPath, $fileContent);

                        $emailLog
                            ->addMedia($tempPath)
                            ->usingFileName($fileName)
                            ->toMediaCollection('attachments');

                        @unlink($tempPath);
                    }
                }
            }

            // Contact::disableAuditing();
            // $emailLog?->contact?->update([
            //     "last_contacted_at" => now()
            // ]);
            // Contact::enableAuditing();
        }

        return response()->json(['message' => 'Webhook processed']);
    }

    public function getOutlookIntegration(Request $request)
    {
        $user = $request->user();

        $integration = Integration::where('provider', Integration::PROVIDER_OUTLOOK)
            ->where('master_id', $user->id)
            ->first();

        return response()->json([
            "code"    => 200,
            "message" => "Outlook integration fetched successfully",
            "data"    => $integration,
            "user"    => $user,
        ]);
    }

    public function deleteOutlookIntegration(Request $request)
    {
        $user = $request->user();

        $integration = Integration::on('tenant')
            ->where('provider', Integration::PROVIDER_OUTLOOK)
            ->where('master_id', $user->id)
            ->first();

        if (!$integration) {
            return response()->json([
                "code"    => 404,
                "message" => "Outlook integration not found",
            ], 404);
        }
        
         // Decode stored tokens/config
        $config = json_decode($integration->value, true);
        $subscriptionId = $config['subscription_id'] ?? null;
        $accessToken = $config['access_token'] ?? null;
        $email = $config['email'] ?? null;
    
        try {
            // 1️⃣ Delete Microsoft subscription if exists
            if ($subscriptionId && $accessToken) {
                Http::withToken($accessToken)
                    ->delete("https://graph.microsoft.com/v1.0/subscriptions/{$subscriptionId}");
            }
        } catch (\Throwable $e) {
            \Log::warning("Failed to delete Outlook subscription: " . $e->getMessage());
            // No need to abort; continue cleaning locally
        }

        $integration->delete();

        return response()->json([
            "code"    => 200,
            "message" => "Outlook integration deleted successfully",
        ]);
    }

    // public function addOutlookIntegration(Request $request)
    // {
    //     $user = $request->user();

    //     $request->validate([
    //         "value" => ["required", "array"],
    //     ]);

    //     $data = Integration::on('tenant')->updateOrCreate(
    //         [
    //             'provider'  => 'outlook',
    //             'key'       => 'config',
    //             'master_id' => $user->id,
    //         ],
    //         [
    //             'value'        => json_encode($request->value),
    //             'connected_at' => now(),
    //         ]
    //     );

    //     return response()->json([
    //         "code"    => 200,
    //         "message" => "Outlook integration saved successfully",
    //         "data"    => $data,
    //     ]);
    // }
}
