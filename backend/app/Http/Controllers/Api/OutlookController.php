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
use Illuminate\Support\Facades\Log;
use App\Models\Reseller;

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
        $connection_order = 0;
        if (!$code || !$state) {
            return response()->json(['message' => 'Missing code or state'], 400);
        }

        $tenantIdentifier = $state['tenant_id'] ?? null;
        $employeeId       = $state['employee_id'] ?? null;

        // 1️⃣ Switch to tenant database
        $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
        $reseller_url = config('app.frontend_url');
        if (!empty($company->reseller_id)) {
            $is_reseller_chk = Reseller::where('id', $company->reseller_id)->first();
            if (!empty($is_reseller_chk->reseller_url)) {
                $reseller_url = $is_reseller_chk->reseller_url;
            }
        }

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
            return redirect($reseller_url . "/$tenantIdentifier/integrations?error=" . urlencode('ms_oauth_error') . '&details=' . urlencode($tokenResponse['error_description'] ?? 'Unknown error') . '&provider=outlook');
        }

        if (!isset($tokenResponse['refresh_token'])) {
            return redirect($reseller_url . "/$tenantIdentifier/integrations?error=" . urlencode('no_refresh_token') . '&provider=outlook');
        }

        $accessToken = $tokenResponse['access_token'];

        // 3️⃣ Get Outlook account details
        $me = Http::withToken($accessToken)->get("https://graph.microsoft.com/v1.0/me")->json();

        $outlookEmail = $me['mail'] ?? $me['userPrincipalName'] ?? null;
        $displayName = $me['displayName'] ?? null;

        if (!$outlookEmail) {
            return redirect($reseller_url . "/$tenantIdentifier/integrations?error=" . urlencode('profile_fetch_failed') . '&provider=outlook');
        }

        // Check if the same email is already connected
        $alreadyConnected = Integration::on('tenant')
            ->where('master_id', $employeeId)
            ->where('connected_account', $outlookEmail)
            ->exists();

        if ($alreadyConnected) {

            return redirect($reseller_url . "/$tenantIdentifier/integrations?error=" . urlencode('This email is already connected. Multiple account connection is not allowed for the same email.') . '&provider=outlook');
        }
        // 4️⃣ Validate that the employee email matches
        $employee = Employee::find($employeeId);
        // if ($employee && $employee->work_email !== $outlookEmail) {
        //     $frontendUrl = $reseller_url;
        //     $integration = Integration::on('tenant')
        //     ->where(function ($q) {
        //         $q->where('provider', 'outlook')
        //         ->orWhere('provider', 'gmail');
        //     })
        //     ->where('connection_order', 0)
        //     ->exists();
        //     if($integration==false){
        //         return redirect($frontendUrl . "/$tenantIdentifier/integrations?error=" . urlencode('email_mismatch') .
        //         '&gmail_email=' . urlencode($outlookEmail) .
        //         '&work_email=' . urlencode($employee->work_email));
        //     }

        // }
        // 5️⃣ Always create a new subscription (unique per tenant)
        $resource = "/me/mailFolders('inbox')/messages";
        $subscription = Http::withToken($accessToken)
            ->post("https://graph.microsoft.com/v1.0/subscriptions", [
                'changeType'        => 'created',
                //'notificationUrl'   => route('outlook.webhook'),
                "notificationUrl"   => env('APP_URL') . "/api/outlook/webhook",
                'resource'          => $resource,
                'expirationDateTime' => now()->addDays(3)->toIso8601String(),
                'clientState'       => $tenantIdentifier . '|' . $employeeId,
            ])
            ->json();
        // Check for Graph API subscription errors
        if (isset($subscription['error'])) {
            return response()->json([
                'message' => 'Failed to create Outlook subscription: ' . ($subscription['error']['message'] ?? 'Unknown error'),
            ], 422);
        }
        // 6️⃣ Save tenant-specific integration
        $account_exist = Integration::on('tenant')->where('account_identifier', 'email')->orderBy('connection_order', 'desc')->first();

        if (!empty($account_exist)) {
            try {
                $connection_order = $account_exist->connection_order + 1;
                $email_account_exist = Integration::on('tenant')->where('connected_account', $outlookEmail)
                    ->orderBy('connection_order', 'desc')->first();
                if ($email_account_exist == false) {
                    $integration = Integration::on('tenant')->create([
                        'value' => json_encode([
                            'email'            => $outlookEmail,
                            'access_token'     => $tokenResponse['access_token'],
                            'refresh_token'    => $tokenResponse['refresh_token'],
                            'expires_at'       => now()->addSeconds($tokenResponse['expires_in']),
                            'subscription_id'  => $subscription['id'] ?? null,
                            'subscription_exp' => $subscription['expirationDateTime'] ?? null,
                        ]),
                        'account_identifier' => 'email',
                        'connected_at' => now(),
                        'provider'  => 'outlook-' . $connection_order,
                        'connected_account'  => $outlookEmail,
                        'key'       => 'config',
                        'connection_order' => $connection_order,
                        'master_id' => $employeeId,
                        'email_name' => $displayName
                    ]);
                } else {
                    return redirect($reseller_url . "/$tenantIdentifier/integrations?error=" . urlencode('Account already exists') . '&provider=outlook');
                }
            } catch (\Exception $e) {
                dd($e->getMessage());
            }
        } else {
            Integration::on('tenant')->updateOrCreate(
                [
                    'provider'  => 'outlook',
                    'key'       => 'config',
                    'master_id' => $employeeId,
                ],
                [
                    'value' => json_encode([
                        'email'            => $outlookEmail,
                        'access_token'     => $tokenResponse['access_token'],
                        'refresh_token'    => $tokenResponse['refresh_token'],
                        'expires_at'       => now()->addSeconds($tokenResponse['expires_in']),
                        'subscription_id'  => $subscription['id'] ?? null,
                        'subscription_exp' => $subscription['expirationDateTime'] ?? null,
                    ]),
                    'connected_at' => now(),
                    'connected_account'  => $outlookEmail,
                    'account_identifier' => 'email',
                    'email_name' => $displayName
                ]
            );
        }
        // 7️⃣ Redirect to frontend
        $params = [
            'outlook' => 'connected',
            'email' => $outlookEmail,
            'provider' => 'outlook',
        ];

        $url = $reseller_url . "/$tenantIdentifier/integrations?" . http_build_query($params);
        return redirect($url);
    }
    public function splitOutlookReply($htmlBody)
    {
        $patterns = [
            '/<div class="OutlookMessageHeader">/i',
            '/<div class="gmail_attr">/i',
            '/-----Original Message-----/i',
            '/<blockquote/i',
            '/From:/i',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $htmlBody, $matches, PREG_OFFSET_CAPTURE)) {
                $pos = $matches[0][1];

                return [
                    'reply'       => trim(substr($htmlBody, 0, $pos)),
                    'quoted_part' => trim(substr($htmlBody, $pos)),
                ];
            }
        }

        // No pattern detected → entire body is reply, nothing quoted
        return [
            'reply'       => trim($htmlBody),
            'quoted_part' => '',
        ];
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

            logger("request-outlook-subscriptionId", [$notification['subscriptionId']]);

            // Switch tenant DB
            $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
            if (!$company) {
                continue;
            }
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            $integration = Integration::on('tenant')
                ->where('provider', 'like', 'outlook%')
                ->where('value', 'like', '%"subscription_id":"' . $notification['subscriptionId'] . '"%')
                ->where('master_id', $employeeId)
                ->first();

            if (!$integration) continue;

            $config      = json_decode($integration->value, true);
            $accessToken = $config['access_token'];

            // 2️⃣ Fetch full reply message
            $resource = $notification['resource'] ?? '';
            $messageId = basename($resource);

            // Fix: Extract pure ID if it's like messages('ID')
            if (preg_match("/\('([^']+)'\)/", $messageId, $matches)) {
                $messageId = $matches[1];
            }

            Log::info("Outlook webhook: fetching message", ['messageId' => $messageId, 'resource' => $resource]);

            $response  = Http::withToken($accessToken)
                ->get("https://graph.microsoft.com/v1.0/me/messages/{$messageId}");

            // 🔄 Refresh token if expired
            if ($response->status() === 401) {
                $accessToken = EmailLog::refreshAccessToken($integration);
                $response    = Http::withToken($accessToken)
                    ->get("https://graph.microsoft.com/v1.0/me/messages/{$messageId}");
            }

            if (!$response->successful()) {
                Log::error("Outlook webhook: failed to fetch message", [
                    'status' => $response->status(),
                    'body' => $response->json(),
                    'messageId' => $messageId
                ]);
                continue;
            }

            $message = $response->json();

            $userResponse = Http::withToken($accessToken)
                ->get('https://graph.microsoft.com/v1.0/me');
            $mailUserId = null;
            if ($userResponse->successful()) {
                $userData = $userResponse->json();
                $mailUserId = $userData['id'] ?? null;
            }

            Log::info("Outlook webhook: message data", [
                'subject' => $message['subject'] ?? 'N/A',
                'internetMessageId' => $message['internetMessageId'] ?? 'N/A',
                'inReplyTo' => $message['inReplyTo'] ?? 'N/A',
                'conversationId' => $message['conversationId'] ?? 'N/A'
            ]);
            // 3️⃣ Identify if this is a REPLY to an email we sent
            $inReplyToId = $message['inReplyTo'] ?? null;
            $conversationId = $message['conversationId'] ?? null;

            $parent = null;

            // ✅ Fallback: if inReplyTo missing, try to find parent by same thread_id (conversationId)
            if (empty($inReplyToId) && !empty($conversationId)) {
                $parent = EmailLog::where('thread_id', $conversationId)
                    ->whereIn('status', [EmailLog::STATUS_SENT, strtolower(EmailLog::STATUS_SENT)])
                    ->latest('id')
                    ->first();
                if ($parent) {
                    $inReplyToId = $parent->message_id;
                    Log::info("Outlook webhook: fallback found parent by conversationId", ['parentId' => $parent->id]);
                }
            }

            if ($inReplyToId) {
                // ✅ First priority: match by inReplyTo (internetMessageId)
                // Handle optional angle brackets
                $cleanId = trim($inReplyToId, '<>');
                $parent = EmailLog::whereIn('message_id', [$inReplyToId, '<' . $cleanId . '>', $cleanId])->first();

                if ($parent) {
                    Log::info("Outlook webhook: parent found by inReplyToId", ['parentId' => $parent->id]);
                }
            }

            if (!$parent && $conversationId) {
                // ✅ Second priority: match by conversationId but only SENT emails
                $parent = EmailLog::where('thread_id', $conversationId)
                    ->whereIn('status', [EmailLog::STATUS_SENT, strtolower(EmailLog::STATUS_SENT)])
                    ->first();
                if ($parent) {
                    Log::info("Outlook webhook: parent found by thread_id", ['parentId' => $parent->id]);
                }
            }

            if (!$parent) {
                Log::warning("Outlook webhook: no parent found for message. Skipping.", [
                    'subject' => $message['subject'] ?? 'N/A',
                    'internetMessageId' => $message['internetMessageId'] ?? 'N/A',
                    'inReplyTo' => $message['inReplyTo'] ?? 'N/A',
                    'conversationId' => $message['conversationId'] ?? 'N/A',
                    'from' => $message['from']['emailAddress']['address'] ?? 'N/A'
                ]);
                continue;
            }

            // 4️⃣ Resolve contact_id
            $contactId = $parent?->contact_id;
            if (!$contactId && !empty($message['from']['emailAddress']['address'])) {
                $contact = Contact::where('email', $message['from']['emailAddress']['address'])
                    ->first();
                $contactId = $contact?->id;
            }



            $rawBody = $message['body']['content'] ?? '';
            $parts = $this->splitOutlookReply($rawBody);

            $currentReply  = $parts['reply'];
            $quotedEmail   = $parts['quoted_part'];
            $separator = ""; // your differentiator

            $combinedBody = $currentReply;

            if (!empty($quotedEmail)) {
                $combinedBody .= $separator . $quotedEmail;
            }
            $emailLog = EmailLog::updateOrCreate(
                [
                    'message_id' => $message['internetMessageId'] ?? null,
                    'status'     => EmailLog::STATUS_RECEIVED,
                ],
                [
                    'parent_id'   => $parent?->id,
                    'agent_id'    => $employeeId,
                    'contact_id'  => $contactId,
                    'to_email'    => $message['toRecipients'][0]['emailAddress']['address'] ?? null,
                    'from_email'  => $message['from']['emailAddress']['address'] ?? null,
                    'subject'     => $message['subject'] ?? null,
                    'body'        => $combinedBody,
                    'thread_id'   => $message['conversationId'] ?? null,
                    'in_reply_to'  => $message['inReplyTo'] ?? $inReplyToId ?? null,
                    'provider'    => 'outlook',
                    'references' => $message['id'] ?? null,
                    'mail_user_id' => $mailUserId,
                    'received_at' => !empty($message['receivedDateTime'])
                        ? \Carbon\Carbon::parse($message['receivedDateTime'])->format('Y-m-d H:i:s')
                        : now(),
                    'connected_email'    => $message['toRecipients'][0]['emailAddress']['address'] ?? null
                ]
            );

            // ⚡ TRIGGER SEQUENCE REPLY LOGIC (Keyword-based auto-reply)
            try {
                Log::info("Outlook webhook: triggering processAiReply", [
                    'parentId'   => $parent?->id,    // SENT email - used to find scheduled step
                    'incomingId' => $emailLog->id,   // RECEIVED email - used for body/keyword matching
                ]);
                app(\App\Services\EmailSequenceService::class)->processAiReply($parent?->id, $emailLog->id);
            } catch (\Exception $e) {
                Log::error("Sequence trigger failed in Outlook webhook: " . $e->getMessage());
            }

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

            // Create in-app notification for agent about incoming email reply
            try {
                $contact = $emailLog->contact;
                $contactName = '';

                if ($contact) {
                    $contactName = trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? ''));
                }

                if (empty($contactName)) {
                    $contactName = $contact->email ?? 'Unknown';
                }

                $preview = \Illuminate\Support\Str::limit(strip_tags($emailLog->body ?? ''), 80);
                $attachmentsCount = $emailLog->getMedia('attachments')->count() ?? 0;

                // Title remains unchanged (contact name is used in frontend directly)
                $title = "Email received from {$contactName}";

                // Description: show message preview or attachment info only
                if (!empty($preview)) {
                    $description = $preview;
                } elseif ($attachmentsCount > 0) {
                    $description = "📎 {$attachmentsCount} attachment" . ($attachmentsCount > 1 ? 's' : '');
                } else {
                    $description = "New email received";
                }

                \App\Models\Tenant\Notification::on('tenant')->create([
                    'title' => $title,
                    'description' => $description,
                    'related_model' => 'EmailLog',
                    'related_model_id' => $emailLog->id,
                    'type' => 'in_app',
                    'created_by_user_id' => null,
                    'assigned_to_user_id' => $contact?->agent_id ?? $emailLog->agent_id,
                    'is_read' => false,
                    'is_email_sent' => false,
                    'is_active' => true,
                ]);
            } catch (\Exception $e) {
                Log::error('Outlook webhook: failed to create notification', [
                    'error' => $e->getMessage(),
                    'emailLogId' => $emailLog->id ?? null,
                ]);
            }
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
            ->where('provider', 'like', 'outlook%')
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

            // No need to abort; continue cleaning locally
        }

        $integration->delete();

        return response()->json([
            "code"    => 200,
            "message" => "Outlook integration deleted successfully",
        ]);
    }
}
