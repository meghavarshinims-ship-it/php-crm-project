<?php

namespace App\Models\Tenant;

use App\Builders\EmailLogBuilder;
use App\Http\Requests\EmailLogRequest;
use App\Http\Requests\UpdateEmailLogStatusRequest;
use App\Mail\EmailMailable;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Support\Facades\Http;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use Illuminate\Support\Facades\Mail;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Config;

class EmailLog extends Model implements HasMedia, AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait, InteractsWithMedia;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $casts = [
        'cc' => 'array',
        'bcc' => 'array',
        "sent_at" => "datetime",
        'is_favorite' => 'boolean',
        'is_read' => 'boolean',
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }
    public const STATUS_RECEIVED = 'RECEIVED';
    public const STATUS_SENT = 'SENT';

    public function newEloquentBuilder($builder)
    {
        return new EmailLogBuilder($builder);
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }
    public function replies()
    {
        return $this->hasMany(EmailLog::class, 'parent_id')->orderBy('received_at', 'asc');
    }

    public function parent()
    {
        return $this->belongsTo(EmailLog::class, 'parent_id');
    }

    public function agent()
    {
        return $this->belongsTo(Employee::class, "agent_id");
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('attachments');
    }

    public function getAttachmentsAttribute()
    {
        $data = $this->getMedia('attachments');

        $attachments = [];

        foreach ($data as $key => $attachment) {
            $attachments[$key]['id'] = $attachment->id;
            $attachments[$key]['type'] = $attachment->mime_type;
            $attachments[$key]['file_name'] = $attachment->file_name;
            $attachments[$key]['name'] = $attachment->name;
            $attachments[$key]['order_column'] = $attachment->order_column;
            $attachments[$key]['url'] = $attachment->getUrl();
        }

        return array_values(Arr::sort($attachments, function ($value) {
            return $value['order_column'];
        }));
    }

    public static function createFromRequest(EmailLogRequest $request)
    {
        self::disableAuditing();
        $emailLog = self::create($request->getEmailLogPayload());

        // ✅ Auto-link reply to parent message
        if (!empty($request->parent_id)) {
            $parent = self::find($request->parent_id);
            if ($parent && $parent->message_id) {
                $emailLog->in_reply_to = $parent->message_id;
                $emailLog->thread_id = $parent->thread_id;
                $emailLog->save();
            }
        }
        self::enableAuditing();

        // Attachments
        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $attachment) {
                $emailLog->addMedia($attachment)->toMediaCollection('attachments');
            }
        }

        $user = $request->user();
        if ($user && !empty($user->email)) {
            $employee = Employee::where('work_email', $user->email)->first();
        } elseif ($user && !empty($user->work_email)) {
            $employee = Employee::where('work_email', $user->work_email)->first();
        } else {
            $employee = Employee::first();
        }

        $from_email = $request->from_email_address ?? $request->from_email;

        // Use the extracted logic for sending via integrations
        return self::sendViaIntegration($emailLog, $from_email, $employee, $request);
    }

    /**
     * Internal method to handle sending an existing EmailLog through integrations.
     */
    public static function sendViaIntegration(EmailLog $emailLog, $fromEmail, ?Employee $employee, $request = null)
    {
        $agentEmail   = $employee?->work_email;
        $adminEmail   = config('mail.from.address');
        $replyToEmail = $agentEmail ?: $adminEmail;

        $providerUsed = 'system';
        $mailSent     = false;

        if (!empty($fromEmail)) {
            $checkIntegration = Integration::whereIn('account_identifier', ['email'])
                ->where('master_id', $employee?->id)
                ->where('connected_account', $fromEmail)
                ->first();

            if (!$checkIntegration && $fromEmail) {
                $checkIntegration = Integration::where('account_identifier', 'imap_smtp')
                    ->where('master_id', 0)
                    ->where('connected_account', $fromEmail)
                    ->first();
            }

            if ($checkIntegration) {
                if (preg_match('/^outlook(?:-\d+)?$/', $checkIntegration->provider)) {
                    $result = self::sendViaOutlook($employee, $emailLog, $request);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $checkIntegration->provider;
                        self::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'references' => $result['references'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                            'mail_user_id' => $result['mail_user_id'] ?? null,
                            'connected_email' => $fromEmail ?? null,
                        ]);
                        self::enableAuditing();
                    }
                } else if (preg_match('/^gmail(?:-\d+)?$/', $checkIntegration->provider)) {
                    $gmailIntegration = Integration::where('account_identifier', 'email')
                        ->where('connected_account', $fromEmail)
                        ->where('master_id', $employee?->id)
                        ->first();

                    $result = self::sendViaGmail($employee, $emailLog, $request, $gmailIntegration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $checkIntegration->provider;
                        self::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                            'connected_email' => $fromEmail ?? null,
                        ]);
                        self::enableAuditing();
                    }
                } else if ($checkIntegration->provider === 'imap_smtp') {
                    $result = self::sendViaCustomSmtp($emailLog, $replyToEmail, $checkIntegration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = 'imap_smtp';
                        self::disableAuditing();
                        $emailLog->update([
                            'connected_email' => $fromEmail,
                        ]);
                        self::enableAuditing();
                    }
                }
            } else {
                auditRelationChange($emailLog, 'created', "email", null, "Account not connected ({$fromEmail})", false);
                return $emailLog;
            }
        } else {
            // ✅ 1️⃣ Try SendGrid first
            $sendGridIntegration = Integration::where('provider', Integration::PROVIDER_SENDGRID)
                ->where('key', 'config')
                ->first();

            if ($sendGridIntegration) {
                $result = self::sendViaSendGrid($emailLog, $replyToEmail, $sendGridIntegration);
                if ($result['success']) {
                    $mailSent     = true;
                    $providerUsed = Integration::PROVIDER_SENDGRID;
                }
            }

            // ✅ 2️⃣ Outlook (Fallback default for user)
            if (!$mailSent) {
                $outlookIntegration = Integration::where('provider', Integration::PROVIDER_OUTLOOK)
                    ->where('key', 'config')
                    ->where('master_id', $employee?->id)
                    ->first();

                if ($outlookIntegration) {
                    $result = self::sendViaOutlook($employee, $emailLog, $request);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = Integration::PROVIDER_OUTLOOK;
                        self::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'references' => $result['references'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                            'mail_user_id' => $result['mail_user_id'] ?? null,
                            'connected_email' => $result['from_email_addr'] ?? null,
                        ]);
                        self::enableAuditing();
                    }
                }
            }

            // ✅ 3️⃣ Gmail (Fallback default for user)
            if (!$mailSent) {
                $gmailIntegration = Integration::where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', 'access_token')
                    ->where('master_id', $employee?->id)
                    ->first();

                if ($gmailIntegration) {
                    $result = self::sendViaGmail($employee, $emailLog, $request, $gmailIntegration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = Integration::PROVIDER_GMAIL;
                        self::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                        ]);
                        self::enableAuditing();
                    }
                }
            }

            // ✅ 4️⃣ Fallback: Laravel default SMTP
            if (!$mailSent) {
                $cc  = is_string($emailLog->cc)  ? json_decode($emailLog->cc, true)  : $emailLog->cc;
                $bcc = is_string($emailLog->bcc) ? json_decode($emailLog->bcc, true) : $emailLog->bcc;

                Mail::to($emailLog->to_email)
                    ->cc($cc ?? [])
                    ->bcc($bcc ?? [])
                    ->send(new EmailMailable($emailLog, $replyToEmail));

                $providerUsed = 'system';
            }
        }

        // Finalize email log entry
        self::disableAuditing();
        $emailLog->update([
            'sent_at'    => now(),
            'status'     => self::STATUS_SENT,
            'provider'   => $providerUsed,
        ]);
        self::enableAuditing();

        // Update contact last activity
        if ($emailLog->contact_id) {
            $contact = Contact::find($emailLog->contact_id);
            if ($contact) {
                $contact->disableAuditing();
                $contact->updateContactUpdatedAt();
                $contact->enableAuditing();
            }
        }

        auditRelationChange($emailLog, 'created', "email", null, "Email sent via {$providerUsed}", false);

        return $emailLog;
    }

    private static function sendViaSendGrid($emailLog, $replyToEmail, $integration)
    {
        try {
            // Dynamically apply SendGrid SMTP settings from Integration value
            $config = json_decode($integration->value, true);

            Config::set([
                'mail.mailers.smtp.host' => $config['MAIL_HOST'] ?? 'smtp.sendgrid.net',
                'mail.mailers.smtp.port' => $config['MAIL_PORT'] ?? 587,
                'mail.mailers.smtp.username' => $config['MAIL_USERNAME'] ?? 'apikey',
                'mail.mailers.smtp.password' => $config['MAIL_PASSWORD'],
                'mail.from.address' => $config['MAIL_FROM_ADDRESS'],
                'mail.from.name' => $config['MAIL_FROM_NAME'] ?? config('app.name'),
            ]);

            Mail::to($emailLog->to_email)
                ->cc($emailLog->cc ?? [])
                ->bcc($emailLog->bcc ?? [])
                ->send(new EmailMailable($emailLog, $replyToEmail));

            return ['success' => true];
        } catch (\Throwable $e) {
            logger()->error("SendGrid sendViaSendGrid exception: " . $e->getMessage());
            return ['success' => false];
        }
    }

    private static function sendViaCustomSmtp($emailLog, $replyToEmail, $integration)
    {
        try {
            $config = json_decode($integration->value, true);

            // Dynamically configure SMTP transport based on integration value
            Config::set([
                'mail.mailers.smtp.host' => $config['mail_host'],
                'mail.mailers.smtp.port' => $config['mail_port'],
                'mail.mailers.smtp.username' => $config['mail_username'],
                'mail.mailers.smtp.password' => $config['mail_password'],
                'mail.mailers.smtp.encryption' => ($config['mail_encryption'] === 'none') ? null : $config['mail_encryption'],
                'mail.from.address' => $config['mail_from_address'],
                'mail.from.name' => $config['mail_from_name'] ?? config('app.name'),
            ]);

            // Clear mailer instance to pick up new config
            Mail::purge('smtp');

            $cc  = is_string($emailLog->cc)  ? json_decode($emailLog->cc, true)  : $emailLog->cc;
            $bcc = is_string($emailLog->bcc) ? json_decode($emailLog->bcc, true) : $emailLog->bcc;

            // Generate Custom Message-ID (<uniqueid@domain>)
            $domain = substr(strrchr($config['mail_from_address'], "@"), 1);
            if (!$domain) $domain = 'crm.com';
            $customMessageId = \Illuminate\Support\Str::random(32) . '@' . $domain;

            $sentMessage = Mail::to($emailLog->to_email)
                ->cc($cc ?? [])
                ->bcc($bcc ?? [])
                ->send(new EmailMailable($emailLog, $config['mail_from_address'], $customMessageId));

            // Sync with IMAP Sent folder
            self::appendSentEmailToImap($emailLog, $config);

            // Update local DB with the CUSTOM Message-ID & Thread ID
            // Standardize format to <id>
            $finalMessageId = '<' . $customMessageId . '>';
            $updateData = ['message_id' => $finalMessageId];

            // If thread_id is missing (New Email), use the MessageID as the thread start
            if (empty($emailLog->thread_id)) {
                $updateData['thread_id'] = $customMessageId;
            }

            $emailLog->update($updateData);

            return [
                'success' => true,
                'message_id' => $finalMessageId
            ];
        } catch (\Throwable $e) {
            logger()->error("Custom SMTP sendViaCustomSmtp exception: " . $e->getMessage());
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Append the sent email to the IMAP Sent folder.
     */
    private static function appendSentEmailToImap($emailLog, array $config)
    {
        try {
            $encryption = $config['imap_encryption'] === 'ssl' ? '/ssl/novalidate-cert' : '/novalidate-cert';
            $host = $config['imap_host'];
            $port = $config['imap_port'];

            $server = "{" . $host . ":" . $port . "/imap" . $encryption . "}";
            $mbox = @imap_open($server, $config['imap_username'], $config['imap_password'], OP_HALFOPEN, 1);

            if (!$mbox) {
                logger()->error("IMAP Open for Sent Sync Failed: " . imap_last_error());
                return false;
            }

            // List folders to find "Sent"
            $list = imap_getmailboxes($mbox, $server, "*");
            $sentFolder = null;
            $patterns = ['/sent/i', '/sent items/i', '/sent messages/i', '/outbox/i'];

            if ($list) {
                foreach ($list as $val) {
                    $name = str_replace($server, '', $val->name);
                    foreach ($patterns as $pattern) {
                        if (preg_match($pattern, $name)) {
                            $sentFolder = $val->name;
                            break 2;
                        }
                    }
                }
            }

            // Fallback if no Sent folder found
            if (!$sentFolder) {
                $sentFolder = $server . "INBOX"; // Better than nothing
            }

            // Close connection
            imap_close($mbox);

            // Re-open specifically for the Sent folder
            $mbox = @imap_open($sentFolder, $config['imap_username'], $config['imap_password'], 0, 1);

            if (!$mbox) {
                logger()->error("IMAP Open Sent Folder Failed: " . imap_last_error());
                return false;
            }

            // Build RFC822 message
            $mailable = new EmailMailable($emailLog, $config['mail_from_address']);
            $rawMessage = $mailable->render(); // This might only be the body, usually we need full headers

            // Generate full raw email message
            $boundary = uniqid('np');
            $headers  = "MIME-Version: 1.0\r\n";
            $headers .= "From: " . $config['mail_from_name'] . " <" . $config['mail_from_address'] . ">\r\n";
            $headers .= "To: " . $emailLog->to_email . "\r\n";

            if (!empty($emailLog->cc)) {
                $cc = is_string($emailLog->cc) ? json_decode($emailLog->cc, true) : $emailLog->cc;
                if (!empty($cc)) {
                    $headers .= "Cc: " . implode(', ', (array)$cc) . "\r\n";
                }
            }

            $headers .= "Subject: " . $emailLog->subject . "\r\n";
            $headers .= "Date: " . date("r") . "\r\n";
            $headers .= "Content-Type: text/html; charset=UTF-8\r\n";
            $headers .= "\r\n"; // End of headers

            $msg = $headers . $rawMessage;

            $result = imap_append($mbox, $sentFolder, $msg);

            if (!$result) {
                logger()->error("IMAP Append Failed: " . imap_last_error());
            }

            imap_close($mbox);
            return $result;
        } catch (\Throwable $e) {
            logger()->error("IMAP Sent Sync Exception: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send mail via Gmail API
     */
    // private static function sendViaGmail($user, $emailLog, $request, $integration)
    // {
    //     try {
    //         // $config      = json_decode($integration->value, true);
    //         // dd($config);
    //         $accessToken = $integration->access_token;

    //         // Build raw RFC822 email
    //         $boundary = uniqid(rand(), true);
    //         $headers  = "From: {$user->work_email}\r\n";
    //         $headers .= "To: {$emailLog->to_email}\r\n";
    //         $headers .= "Subject: {$emailLog->subject}\r\n";
    //         $headers .= "MIME-Version: 1.0\r\n";
    //         $headers .= "Content-Type: multipart/mixed; boundary=\"$boundary\"\r\n\r\n";

    //         $body  = "--$boundary\r\n";
    //         $body .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";
    //         $body .= $emailLog->body . "\r\n\r\n";

    //         // Attachments
    //         $mediaItems = $emailLog->getMedia('attachments');
    //         foreach ($mediaItems as $attachment) {
    //             $fileContent = base64_encode(file_get_contents($attachment->getPath()));
    //             $body .= "--$boundary\r\n";
    //             $body .= "Content-Type: {$attachment->mime_type}; name=\"{$attachment->file_name}\"\r\n";
    //             $body .= "Content-Disposition: attachment; filename=\"{$attachment->file_name}\"\r\n";
    //             $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
    //             $body .= chunk_split($fileContent) . "\r\n";
    //         }

    //         $body .= "--$boundary--";

    //         $rawMessage = base64_encode($headers . $body);
    //         $rawMessage = str_replace(['+', '/', '='], ['-', '_', ''], $rawMessage); // URL safe base64

    //         $payload = ['raw' => $rawMessage];

    //         $response = Http::withToken($accessToken)
    //             ->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);

    //         if ($response->status() === 401) {
    //             $accessToken = self::refreshGmailToken($user);
    //             Log::info('Gmail Response', [$accessToken,$request->parent_id,$request->current_body]);
    //             $response = Http::withToken($accessToken)
    //                 ->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);
    //         }

    //         if (!$response->successful()) {
    //             logger()->error("Gmail sendMail failed", ['response' => $response->json()]);
    //             return ['success' => false];
    //         }

    //         $data = $response->json();

    //         return [
    //             'success'    => true,
    //             'message_id' => $data['id'] ?? null,
    //             'thread_id'  => $data['threadId'] ?? null,
    //         ];
    //     } catch (\Throwable $e) {
    //         logger()->error("Gmail sendViaGmail exception: " . $e->getMessage());
    //         return ['success' => false];
    //     }
    // }
    private static function fetchMessageIdHeader($accessToken, $gmailApiMessageId)
    {
        $resp = Http::withToken($accessToken)->get(
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/{$gmailApiMessageId}",
            [
                'format' => 'metadata',
                'metadataHeaders' => 'Message-ID',
            ]
        );

        if (!$resp->successful()) {
            return null;
        }

        foreach ($resp['payload']['headers'] as $header) {
            if (strtolower($header['name']) === 'message-id') {
                return $header['value'];  // ✓ REAL Message-ID header
            }
        }

        return null;
    }
    private static function fetchThreadHeaders($accessToken, $gmailApiMessageId)
    {
        //$gmailApiMessageId = '19aa12667e1df01a';
        // $response = Http::get(
        //   'https://oauth2.googleapis.com/tokeninfo',
        //   ['access_token' => $accessToken]
        // );

        $resp = Http::withToken($accessToken)->get(
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/{$gmailApiMessageId}",
            //  [
            //     'format' => 'full',
            //   // 'metadataHeaders' => 'Message-ID,In-Reply-To,References'
            // ]
            [
                'format' => 'metadata',
                'metadataHeaders' => ['Message-ID', 'In-Reply-To', 'References']
            ]
        );

        logger()->info("accessToken 1", [$accessToken]);

        if (!$resp->successful()) {

            return [null, null, null];
        }

        $message = $resp->json();

        $headers = $message['payload']['headers'] ?? [];

        $messageIdHeader = null;
        $inReplyTo = null;
        $references = null;

        foreach ($headers as $header) {

            switch (strtolower($header['name'])) {
                case 'message-id':
                    $messageIdHeader = $header['value'];
                    break;
                case 'in-reply-to':
                    $inReplyTo = $header['value'];
                    break;
                case 'references':
                    $references = $header['value'];
                    break;
            }
        }

        return [$messageIdHeader, $inReplyTo, $references];
    }

    private static function sendViaGmailOLD($user, $emailLog, $request, $integration)
    {
        try {
            $accessToken = $integration->value;

            // $accessToken = 'ya29.a0ATi6K2sYXjC386CmwLFc-tHiAofRjbq9zU7cvxtBuJs11YdmQNl66a3_WrARAWB5K43DaSn5ctWUHBlKF0K6Kv2hewrbwEv22mLqgbq8tp1kOKn6HL9Qfk7TPFk6SEgWKBBLVwhTSNyST3ni_PC7yofd0Y7zi58Tp1eRLnP968K0fZzvL7t-Uk8PAP1v05QOiDFnJJiPaCgYKARgSARASFQHGX2MiMsI9om4Pj2bCUlaENJKEEA0207';
            $id = $emailLog->id;
            $gmailThreadId = "";
            $emailLog1 = EmailLog::where('id', $request->parent_id)->first();
            if (!empty($emailLog1)) {
                $gmailApiMessageId = $emailLog1->message_id;
                $gmailThreadId     = $emailLog1->thread_id;
                $messageIdHeader   = $emailLog1->gmail_message_header_id; // REAL message-id header

                $ret_d =
                    self::fetchThreadHeaders($accessToken, $gmailApiMessageId);
                $messageIdHeader = $ret_d[0] ?? null;
                $inReplyTo = $ret_d[1] ?? null;
                $references = $ret_d[2] ?? null;
            }

            // Ensure <...> wrapper exists
            // if ($messageIdHeader && strpos($messageIdHeader, '<') === false) {
            //     $messageIdHeader = "<{$messageIdHeader}>";
            // }

            // -------------------------------------------------
            // BUILD RFC822 EMAIL HEADERS
            // -------------------------------------------------
            $boundary = uniqid("hub_", true);

            $headers  = "From: {$user->work_email}\r\n";
            $headers .= "To: {$emailLog->to_email}\r\n";

            $subject = $emailLog->subject;
            $cleanSubject = preg_replace('/^(Re:\s*)+/i', '', trim($emailLog->subject));

            $subject = $cleanSubject;

            if ($gmailThreadId && stripos($subject, 'Re:') !== 0) {
                $subject = "" . $subject;
            }


            $headers .= "Subject: {$subject}\r\n";

            // Threading headers
            if (isset($messageIdHeader)) {
                if ($messageIdHeader) {
                    $headers .= "In-Reply-To: {$messageIdHeader}\r\n";
                    $headers .= "References: {$messageIdHeader}\r\n";
                }
            }

            $headers .= "MIME-Version: 1.0\r\n";
            $headers .= "Content-Type: multipart/mixed; boundary=\"{$boundary}\"\r\n\r\n";

            // -------------------------------------------------
            // BUILD BODY (GMAIL-STYLE QUOTING)
            // -------------------------------------------------
            $body  = "--{$boundary}\r\n";
            $body .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";

            if (!empty($emailLog->parent_body)) {

                // Gmail native quote format
                $quoted = sprintf(
                    "<br>On %s, %s wrote:<br>
                        <blockquote style='margin:0 0 0 10px;border-left:1px solid #ccc;padding-left:8px;'>
                            %s
                        </blockquote><br>",
                    $emailLog->parent_date,
                    e($emailLog->parent_from),
                    nl2br("> " . str_replace("\n", "\n> ", e($emailLog->parent_body)))
                );

                $body .= $emailLog->body . $quoted . "\r\n\r\n";
            } else {
                $body .= $emailLog->body . "\r\n\r\n";
            }

            // -------------------------------------------------
            // ATTACHMENTS
            // -------------------------------------------------
            foreach ($emailLog->getMedia('attachments') as $attachment) {
                $fileContent = base64_encode(file_get_contents($attachment->getPath()));

                $body .= "--{$boundary}\r\n";
                $body .= "Content-Type: {$attachment->mime_type}; name=\"{$attachment->file_name}\"\r\n";
                $body .= "Content-Disposition: attachment; filename=\"{$attachment->file_name}\"\r\n";
                $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
                $body .= chunk_split($fileContent) . "\r\n";
            }

            $body .= "--{$boundary}--";

            // -------------------------------------------------
            // SEND VIA GMAIL API
            // -------------------------------------------------
            $raw = base64_encode($headers . $body);
            $raw = str_replace(['+', '/', '='], ['-', '_', ''], $raw);

            $payload = ['raw' => $raw];

            if ($gmailThreadId) {
                $payload['threadId'] = $gmailThreadId;
            }

            $response = Http::withToken($accessToken)
                ->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);
            // Refresh token on error

            if ($response->status() === 401) {
                $accessToken = self::refreshGmailToken($user);

                $response = Http::withToken($accessToken)
                    ->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);
            }

            if (!$response->successful()) {
                logger()->error("Gmail sendMail FAILED", ['response' => $response->json()]);
                return ['success' => false];
            }

            $data = $response->json();

            // -------------------------------------------------
            // SAVE THREAD + REAL MESSAGE-ID HEADER
            // -------------------------------------------------
            EmailLog::where('id', $emailLog->id)->update([
                'message_id' => $data['id'],   // Gmail API ID
                'thread_id'  => $data['threadId'],
                'gmail_message_header_id' => isset($messageIdHeader) ? $messageIdHeader : null,
                'references'              => isset($references) ? $references : null,
                'in_reply_to'             => isset($inReplyTo) ? $inReplyTo : null
            ]);

            return [
                'success'    => true,
                'message_id' => $data['id'],
                'thread_id'  => $data['threadId']
            ];
        } catch (\Throwable $e) {
            logger()->error("Gmail sendViaGmail exception: " . $e->getMessage() . " " . $e->getLine());
            return ['success' => false];
        }
    }






    /**
     * Refresh Gmail Access Token
     */
    private static function refreshGmailToken($user, $from_email_address = '')
    {
        try {
            // Get refresh token integration
            // Get refresh token integration
            if (isset($from_email_address) && !empty($from_email_address)) {
                $refreshTokenIntegration = Integration::where('connected_account', $from_email_address)
                    ->where('key', 'refresh_token')
                    ->where('master_id', $user?->id)
                    ->first();
            } else {
                $refreshTokenIntegration = Integration::where('provider', 'gmail')
                    ->where('key', 'refresh_token')
                    ->where('master_id', $user?->id)
                    ->first();
            }


            // Fixed: Check if refresh token is missing or empty
            if (!$refreshTokenIntegration || !$refreshTokenIntegration->value) {
                throw new \Exception("No refresh token available for user");
            }

            $refreshToken = $refreshTokenIntegration->value;

            $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'client_id'     => env("GOOGLE_EMAIL_CLIENT_ID"),
                'client_secret' => env("GOOGLE_EMAIL_CLIENT_SECRET"),
                'refresh_token' => $refreshToken,
                'grant_type'    => 'refresh_token',
            ]);

            if (!$response->successful()) {
                logger()->error("Gmail token refresh HTTP error", [
                    'status' => $response->status(),
                    'response' => $response->json()
                ]);
                throw new \Exception("Failed to refresh Gmail token: HTTP " . $response->status());
            }

            $tokenResponse = $response->json();

            if (!isset($tokenResponse['access_token'])) {
                logger()->error("Gmail token refresh response missing access_token", [
                    'response' => $tokenResponse,
                    'mail_user_id' => $user?->id
                ]);
                throw new \Exception("Failed to refresh Gmail token: No access token in response");
            }

            // Update access token
            $accessTokenIntegration = Integration::where('provider', 'gmail')
                ->where('key', 'access_token')
                ->where('master_id', $user?->id)
                ->first();

            if ($accessTokenIntegration) {
                $accessTokenIntegration->update(['value' => $tokenResponse['access_token']]);
            } else {
                // Create new access token record if it doesn't exist
                Integration::create([
                    'provider' => 'gmail',
                    'key' => 'access_token',
                    'value' => $tokenResponse['access_token'],
                    'master_id' => $user?->id
                ]);
            }

            // Update refresh token if a new one is provided
            if (isset($tokenResponse['refresh_token'])) {
                $refreshTokenIntegration->update(['value' => $tokenResponse['refresh_token']]);
            }

            // Update expires_at if provided
            if (isset($tokenResponse['expires_in'])) {
                $expiresAtIntegration = Integration::where('provider', 'gmail')
                    ->where('key', 'expires_at')
                    ->where('master_id', $user?->id)
                    ->first();

                $expiresAt = now()->addSeconds($tokenResponse['expires_in'])->toISOString();

                if ($expiresAtIntegration) {
                    $expiresAtIntegration->update(['value' => $expiresAt]);
                } else {
                    Integration::create([
                        'provider' => 'gmail',
                        'key' => 'expires_at',
                        'value' => $expiresAt,
                        'master_id' => $user?->id
                    ]);
                }
            }

            // logger()->info("Gmail token refreshed successfully", [
            //     'user_id' => $user?->id,
            //     'expires_in' => $tokenResponse['expires_in'] ?? 'unknown'
            // ]);

            return $tokenResponse['access_token'];
        } catch (\Throwable $e) {
            logger()->error("Gmail token refresh failed", [
                'mail_user_id' => $user?->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }


    public static function cleanOutlookHtml($html)
    {
        // Fix missing quote indentation
        $html = preg_replace('/<blockquote/i', '<blockquote style="border-left:2px solid #ccc;margin-left:10px;padding-left:10px;"', $html);

        // Remove hidden Outlook tags but keep common ones
        $html = preg_replace('/<o:p>.*?<\/o:p>/i', '', $html);

        // Normalize font without stripping all spans (only strip mso tags but keep content)
        $html = preg_replace('/<span[^>]*mso-[^>]*>(.*?)<\/span>/i', '$1', $html);

        // Normalize font
        $html = '<div style="font-family:Segoe UI,Arial;font-size:14px;color:#000;">' . $html . '</div>';

        return $html;
    }

    private static function sendViaOutlook($user, $emailLog, $request)
    {
        $form_email = '';
        if ($request->has('from_email_address')) {
            $form_email = $request->from_email_address;
        } else if ($request->has('from_email')) {
            $form_email = $request->from_email;
        }
        if (isset($form_email) && (!empty($form_email))) {
            $integration = Integration::where('connected_account', $form_email)
                ->where('master_id', $user?->id)
                ->where('connected_account', $form_email)
                ->first();
        } else {
            $integration = Integration::where('provider', 'outlook')
                ->where('key', 'config')
                ->where('master_id', $user?->id)
                ->first();
        }


        if (!$integration) {
            return ['success' => false];
        }

        try {
            $config = json_decode($integration->value, true);
            $accessToken = $config['access_token'];
            $from_email_addr = $config['email'];
            // -------------------------------
            //  Attachments (≤ 4MB)
            // -------------------------------
            $mediaItems = $emailLog->getMedia('attachments');
            $attachments = [];
            $largeLinksHtml = '';
            foreach ($mediaItems as $attachment) {
                if ($attachment->size <= 4194304) {
                    $attachments[] = [
                        '@odata.type'  => '#microsoft.graph.fileAttachment',
                        'name'         => $attachment->file_name,
                        'contentBytes' => base64_encode(file_get_contents($attachment->getPath())),
                    ];
                } else {
                    /** LARGE FILE — Store in disk & attach link */
                    $fileName = time() . '_' . $attachment->file_name;

                    Storage::disk('crm_attachments')->put(
                        $fileName,
                        file_get_contents($attachment->getPath())
                    );

                    // Signed URL valid for 7 days
                    $signedUrl = URL::temporarySignedRoute(
                        'crm.file.download',
                        now()->addDays(30),
                        ['file' => $fileName]
                    );
                    $largeLinksHtml .= "
                        <p>
                            <strong>{$attachment->file_name}</strong><br>
                            <a href=\"{$signedUrl}\" target=\"_blank\">Download Attachment</a>
                        </p>
                    ";
                }
            }

            // ----------------------------------------------------
            // Detect if this email is a REPLY to an existing email
            // ----------------------------------------------------
            $parent = null;

            if (!empty($emailLog->in_reply_to)) {
                $parent = self::where('message_id', $emailLog->in_reply_to)->first();
            } elseif (!empty($emailLog->parent_id)) {
                $parent = self::find($emailLog->parent_id);
            }

            $graphMessageId = $parent?->references;

            // If references is an internet message ID, try to find the Graph ID
            if ($graphMessageId && strpos($graphMessageId, '<') !== false) {
                $internetId = addslashes($graphMessageId);
                $lookup = Http::withToken($accessToken)->get("https://graph.microsoft.com/v1.0/me/messages?\$filter=internetMessageId eq '{$internetId}'")->json();
                if (!empty($lookup['value'][0]['id'])) {
                    $graphMessageId = $lookup['value'][0]['id'];
                }
            }

            if (empty($graphMessageId) && !empty($parent)) {
                Log::warning('Outlook reply: No Graph ID found for parent', ['parent_id' => $parent->id]);
            }

            if (!empty($graphMessageId)) {
                $createReply = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/messages/{$graphMessageId}/createReply")
                    ->json();

                $draftId = $createReply['id'] ?? null;

                if (!$draftId) {
                    Log::error('Outlook reply failed: could not create draft', [
                        'graphMessageId' => $graphMessageId,
                        'response' => $createReply
                    ]);
                    // Fallback to normal send
                    $graphMessageId = null;
                }
            }

            if (!empty($graphMessageId)) {
                // STEP 2: Fetch Outlook auto-generated reply body
                $draftData = Http::withToken($accessToken)
                    ->get("https://graph.microsoft.com/v1.0/me/messages/{$draftId}")
                    ->json();

                $outlookReplyHtml = $draftData['body']['content'] ?? '';

                // Fix: use body from request or model
                $newBody = $request->body ?? $request->current_body ?? $emailLog->body;
                $emailLog->body = $newBody;

                $mergedBody = self::cleanOutlookHtml("
                        <div>{$newBody}</div>
                        " . (!empty($largeLinksHtml) ? "
                        <br><hr>
                        <h3>Download Attachments</h3>
                        {$largeLinksHtml}
                        " : "") . "
                        <br><br>
                        {$outlookReplyHtml}
                    ");

                // Prepare recipients - always ensure it goes to the intended recipient
                $toRecipients = [
                    [
                        'emailAddress' => [
                            'address' => $emailLog->to_email
                        ]
                    ]
                ];

                // Handle CC/BCC
                $ccRecipients = [];
                $cc = is_string($emailLog->cc) ? json_decode($emailLog->cc, true) : $emailLog->cc;
                if (!empty($cc) && is_array($cc)) {
                    foreach ($cc as $c) {
                        $ccRecipients[] = ['emailAddress' => ['address' => $c]];
                    }
                }

                $bccRecipients = [];
                $bcc = is_string($emailLog->bcc) ? json_decode($emailLog->bcc, true) : $emailLog->bcc;
                if (!empty($bcc) && is_array($bcc)) {
                    foreach ($bcc as $b) {
                        $bccRecipients[] = ['emailAddress' => ['address' => $b]];
                    }
                }

                // NOTE: Microsoft Graph API does NOT support adding attachments via PATCH.
                // Attachments must be POSTed separately to /messages/{draftId}/attachments.
                $updatePayload = [
                    'body' => [
                        'contentType' => 'HTML',
                        'content' => $mergedBody,
                    ],
                    'toRecipients' => $toRecipients,
                    'ccRecipients' => $ccRecipients,
                    'bccRecipients' => $bccRecipients,
                ];

                $patchResponse = Http::withToken($accessToken)
                    ->patch("https://graph.microsoft.com/v1.0/me/messages/{$draftId}", $updatePayload);

                if (!$patchResponse->successful()) {
                    Log::error('Outlook reply patch failed', ['status' => $patchResponse->status(), 'response' => $patchResponse->json()]);
                }

                // -------------------------------------------------------
                // Upload attachments individually to the draft BEFORE send
                // Graph API requires POST /messages/{id}/attachments per file
                // -------------------------------------------------------
                foreach ($attachments as $att) {
                    $attResponse = Http::withToken($accessToken)
                        ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/attachments", $att);

                    if (!$attResponse->successful()) {
                        Log::error('Outlook reply: failed to attach file to draft', [
                            'draftId'  => $draftId,
                            'fileName' => $att['name'] ?? 'unknown',
                            'status'   => $attResponse->status(),
                            'response' => $attResponse->json(),
                        ]);
                    }
                }

                // STEP 3: Send the reply
                $sendResponse = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");

                if ($sendResponse->status() === 401) {
                    $accessToken = self::refreshAccessToken($integration);
                    $sendResponse = Http::withToken($accessToken)
                        ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");
                }

                if ($sendResponse->successful()) {
                    // Success! Let's get the metadata
                    usleep(500000); // Wait a bit for indexing
                    $sentMessage = Http::withToken($accessToken)
                        ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
                        ->json();

                    $msg = $sentMessage['value'][0] ?? null;

                    Log::info('Outlook reply sent successfully', [
                        'email_log_id' => $emailLog->id,
                        'to' => $emailLog->to_email,
                        'message_id' => $msg['internetMessageId'] ?? null
                    ]);

                    return [
                        'success' => true,
                        'message_id' => $msg['internetMessageId'] ?? null,
                        'references' => $msg['id'] ?? null,
                        'thread_id'  => $msg['conversationId'] ?? null,
                        'from_email_addr' => $from_email_addr,
                    ];
                }
            }

            // ----------------------------------------------------
            // NEW EMAIL MODE → sendMail
            // ----------------------------------------------------

            $finalBody = "
                <div>{$emailLog->body}</div>
                " . (!empty($largeLinksHtml) ? "
                <br><hr>
                <h3>Download Attachments</h3>
                {$largeLinksHtml}
                " : "") . "
            ";
            $ccList  = is_string($emailLog->cc)  ? json_decode($emailLog->cc, true)  : $emailLog->cc;
            $bccList = is_string($emailLog->bcc) ? json_decode($emailLog->bcc, true) : $emailLog->bcc;

            $ccRecipients = collect($ccList ?? [])
                ->filter()
                ->map(fn($email) => [
                    'emailAddress' => [
                        'address' => $email
                    ]
                ])
                ->values()
                ->toArray();

            $bccRecipients = collect($bccList ?? [])
                ->filter()
                ->map(fn($email) => [
                    'emailAddress' => [
                        'address' => $email
                    ]
                ])
                ->values()
                ->toArray();
            $payload = [
                'message' => [
                    'subject' => $emailLog->subject,
                    'body' => [
                        'contentType' => 'HTML',
                        'content' => $finalBody,
                    ],
                    'toRecipients' => [
                        ['emailAddress' => ['address' => $emailLog->to_email]],
                    ],
                    'ccRecipients'  => $ccRecipients,   // ✅ CC added
                    'bccRecipients' => $bccRecipients,  // ✅ BCC added
                    'attachments' => $attachments,
                ],
                'saveToSentItems' => true,
            ];

            $response = Http::withToken($accessToken)
                ->post("https://graph.microsoft.com/v1.0/me/sendMail", $payload);

            if ($response->status() === 401) {
                $accessToken = self::refreshAccessToken($integration);

                $response = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/sendMail", $payload);
            }

            if (!$response->successful()) {
                logger()->error('Outlook sendMail failed', ['response' => $response->json()]);
                return ['success' => false];
            }

            // Fetch user ID and sent message metadata
            $userResponse = Http::withToken($accessToken)->get("https://graph.microsoft.com/v1.0/me");
            $mailUserId = $userResponse->json()['id'] ?? null;

            $sentMessage = Http::withToken($accessToken)
                ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
                ->json();

            $msg = $sentMessage['value'][0] ?? null;

            Log::info('Outlook email sent successfully', [
                'email_log_id' => $emailLog->id,
                'to' => $emailLog->to_email,
                'message_id' => $msg['internetMessageId'] ?? null
            ]);

            return [
                'success' => true,
                'message_id' => $msg['internetMessageId'] ?? null,
                'references' => $msg['id'] ?? null,
                'thread_id'  => $msg['conversationId'] ?? null,
                'mail_user_id' => $mailUserId,
                'from_email_addr' => $from_email_addr,
            ];
        } catch (\Throwable $e) {
            logger()->error("Outlook sendViaOutlook exception: {$e->getMessage()} on line {$e->getLine()}");
            return ['success' => false];
        }
    }



    public static function refreshAccessToken($integration)
    {
        $config = json_decode($integration->value, true);

        if (empty($config['refresh_token'])) {
            throw new \Exception("No refresh token available");
        }

        $response = Http::asForm()->post(config('services.microsoft.authority') . '/oauth2/v2.0/token', [
            'client_id'     => config('services.microsoft.client_id'),
            'client_secret' => config('services.microsoft.client_secret'),
            'redirect_uri'  => config('services.microsoft.redirect_uri'),
            'grant_type'    => 'refresh_token',
            'refresh_token' => $config['refresh_token'],
        ]);

        $tokenResponse = $response->json();

        if (!isset($tokenResponse['access_token'])) {
            logger()->error("Failed to refresh Outlook token", ['response' => $tokenResponse]);
            throw new \Exception("Failed to refresh Outlook token");
        }

        // Update integration with new tokens
        $config['access_token'] = $tokenResponse['access_token'];
        $config['expires_at']   = now()->addSeconds($tokenResponse['expires_in']);
        if (isset($tokenResponse['refresh_token'])) {
            $config['refresh_token'] = $tokenResponse['refresh_token']; // replace old one
        }

        $integration->update([
            'value' => json_encode($config),
        ]);

        return $config['access_token'];
    }

    public function updateFromRequest(UpdateEmailLogStatusRequest $request)
    {
        $this->update($request->getEmailLogPayload());

        $this->contact->updateContactUpdatedAt();

        return $this;
    }

    public static function getProvider($request)
    {
        $user = $request->user();

        $form_email = null;
        if ($request->has('from_email_address')) {
            $form_email = $request->from_email_address;
        } else if ($request->has('from_email')) {
            $form_email = $request->from_email;
        }
        $from_email_address = $form_email;



        if (empty($from_email_address)) {
            $integration = Integration::where("master_id", $user->id)
                ->where("provider", Integration::PROVIDER_OUTLOOK)
                ->first();
            if (!$integration) {
                $integration = Integration::where("master_id", $user->id)
                    ->where("provider", Integration::PROVIDER_GMAIL)
                    ->first();

                if (!$integration) {
                    return "system";
                }

                return Integration::PROVIDER_GMAIL;
            }
            return Integration::PROVIDER_OUTLOOK;
        } else {
            $integration = Integration::where("connected_account", $from_email_address)
                ->where(function ($q) use ($user) {
                    $q->where("master_id", $user->id)
                        ->orWhere("master_id", 0); // Company-wide integrations (IMAP/SMTP)
                })
                ->first();

            if (!$integration) {
                return "system";
            }

            return $integration->provider;
        }
    }

    private static function sendViaGmail($user, $emailLog, $request, $integration)
    {

        try {
            $form_email = null;
            if ($request->has('from_email_address')) {
                $form_email = $request->from_email_address;
            } else if ($request->has('from_email')) {
                $form_email = $request->from_email;
            }
            $accessToken = self::refreshGmailToken($user, $form_email);

            // $accessToken = $integration->value;
            logger()->info("Integration", [
                $integration
            ]);
            $gmailThreadId   = "";
            $inReplyTo       = null;
            $references      = null;
            $messageIdHeader = null;

            // ------------------ Threading ------------------
            if ($request->parent_id) {
                $emailLog1 = EmailLog::find($request->parent_id);

                if ($emailLog1) {
                    $threadMessageId = $emailLog1->message_id;

                    [$messageIdHeader, $inReplyTo, $references] =
                        self::fetchThreadHeaders($accessToken, $threadMessageId);

                    $gmailThreadId = $emailLog1->thread_id;
                    // logger()->info("messageIdHeader", [
                    //     $messageIdHeader, $references
                    // ]);
                }
            }

            // ------------------ Build RFC822 email ------------------
            $boundary = uniqid("hub_", true);

            $headers  = "From: {$user->work_email}\r\n";
            $headers .= "Sender: {$user->work_email}\r\n";
            $headers .= "To: " . trim($emailLog->to_email) . "\r\n";

            $ccList  = is_string($emailLog->cc)  ? json_decode($emailLog->cc, true)  : $emailLog->cc;
            $bccList = is_string($emailLog->bcc) ? json_decode($emailLog->bcc, true) : $emailLog->bcc;

            $ccList  = array_filter($ccList ?? []);
            $bccList = array_filter($bccList ?? []);

            if (!empty($ccList)) {
                $headers .= "Cc: " . implode(',', $ccList) . "\r\n";
            }

            if (!empty($bccList)) {
                $headers .= "Bcc: " . implode(',', $bccList) . "\r\n";
            }

            // Clean and encode subject properly
            $subject = preg_replace('/^(Re:\s*)+/i', '', trim($emailLog->subject));
            $subject = self::encodeSubject($subject); // Encode non-ASCII characters
            $headers .= "Subject: {$subject}\r\n";

            if ($messageIdHeader) {
                $headers .= "In-Reply-To: {$messageIdHeader}\r\n";
                $headers .= "References: {$messageIdHeader}\r\n";
            }

            $headers .= "MIME-Version: 1.0\r\n";
            $headers .= "Content-Type: multipart/mixed; boundary=\"{$boundary}\"\r\n\r\n";

            // ------------------ Body ------------------
            // Clean and ensure UTF-8 encoding
            $finalBodyHtml = self::cleanUtf8($emailLog->body);

            if (!empty($emailLog->parent_body)) {
                $parentBody = self::cleanUtf8($emailLog->parent_body);
                $parentFrom = self::cleanUtf8($emailLog->parent_from);

                $quoted = sprintf(
                    "<br>On %s, %s wrote:<br>
                    <blockquote style='margin:0 0 0 10px;border-left:1px solid #ccc;padding-left:8px;'>
                        %s
                    </blockquote><br>",
                    $emailLog->parent_date,
                    e($parentFrom),
                    nl2br("> " . str_replace("\n", "\n> ", e($parentBody)))
                );
                $finalBodyHtml .= $quoted;
            }


            // ------------------ Handle attachments ------------------
            $largeAttachmentLinks = [];
            $MAX_GMAIL = 25 * 1024 * 1024; // 25 MB

            // Start building the complete message body
            $messageBody = "";

            // Add HTML body part first
            $messageBody .= "--{$boundary}\r\n";
            $messageBody .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";
            $messageBody .= $finalBodyHtml . "\r\n\r\n";

            // Get current tenant identifier from request
            $tenantIdentifier = null;
            $tenantId = null;
            $company = null;

            // Method 1: Get from request headers (x-tenant)
            if ($request->hasHeader('x-tenant')) {
                $tenantIdentifier = $request->header('x-tenant');
                $company = Company::on('mysql')->where('identifier', $tenantIdentifier)->first();
                if ($company) {
                    $tenantId = $company->id;
                }
            }


            if (!$tenantIdentifier || !$company) {
                logger()->warning("Tenant context not found for large attachments", [
                    'user_id' => $user->id ?? null,
                    'email_log_id' => $emailLog->id ?? null,
                    'x-tenant_header' => $request->header('x-tenant'),
                    'tenantname_param' => $request->input('tenantname')
                ]);
            }

            // Process regular attachments
            $mediaItems = $emailLog->getMedia('attachments');

            Log::info('Gmail sendViaGmail: attachment count', [
                'email_log_id'    => $emailLog->id,
                'attachment_count' => $mediaItems->count(),
                'media_ids'       => $mediaItems->pluck('id')->toArray(),
            ]);

            foreach ($mediaItems as $attachment) {
                $path     = $attachment->getPath();
                $fileName = $attachment->file_name;
                $mime     = $attachment->mime_type;
                $size     = file_exists($path) ? filesize($path) : 0;

                Log::info('Gmail sendViaGmail: processing attachment', [
                    'fileName'    => $fileName,
                    'path'        => $path,
                    'file_exists' => file_exists($path),
                    'size'        => $size,
                    'mime'        => $mime,
                ]);

                // Clean filename for UTF-8
                $fileName = self::cleanUtf8($fileName);

                if (!file_exists($path) || $size === 0) {
                    Log::error('Gmail sendViaGmail: attachment file missing or empty', [
                        'fileName' => $fileName,
                        'path'     => $path,
                    ]);
                    continue;
                }

                if ($size > $MAX_GMAIL) {
                    if ($tenantIdentifier && $company) {
                        // Upload to local filesystem and generate secure link
                        $downloadLink = self::uploadToLocalFilesystem($path, $fileName, $mime, $emailLog->id, $tenantId, $tenantIdentifier);
                        $largeAttachmentLinks[] = [
                            'name' => $fileName,
                            'link' => $downloadLink,
                            'size' => self::formatBytes($size)
                        ];
                    } else {
                        // Can't handle large files without tenant context
                        $largeAttachmentLinks[] = [
                            'name' => $fileName,
                            'link' => '#',
                            'size' => self::formatBytes($size),
                            'error' => 'File too large (' . self::formatBytes($size) . ') - Please contact sender for alternative delivery'
                        ];
                    }
                } else {
                    // Normal Gmail attachment
                    $fileContent = base64_encode(file_get_contents($path));

                    $messageBody .= "--{$boundary}\r\n";
                    $messageBody .= "Content-Type: {$mime}; name=\"{$fileName}\"\r\n";
                    $messageBody .= "Content-Disposition: attachment; filename=\"{$fileName}\"\r\n";
                    $messageBody .= "Content-Transfer-Encoding: base64\r\n\r\n";
                    $messageBody .= chunk_split($fileContent) . "\r\n";
                }
            }

            // Add large attachments links if any
            if (!empty($largeAttachmentLinks)) {
                $largeAttachmentsHtml = "<br><br><b>Large File Attachments:</b><br>";
                $hasValidLinks = false;

                // Build the list of valid links
                $validLinks = [];
                foreach ($largeAttachmentLinks as $item) {
                    if (!isset($item['error'])) {
                        $hasValidLinks = true;
                        $validLinks[] = $item;
                    }
                }

                if ($hasValidLinks) {
                    $largeAttachmentsHtml .= "The following files are too large for direct email attachment. You can download them using the links below (available for 30 days):<br><ul>";

                    foreach ($validLinks as $item) {
                        // Use target="_blank" and add noreferrer for better compatibility
                        $largeAttachmentsHtml .= "<li><a href='{$item['link']}' target='_blank' rel='noopener noreferrer'>{$item['name']}</a> ({$item['size']})</li>";
                    }

                    $largeAttachmentsHtml .= "</ul>";
                    $largeAttachmentsHtml .= "<small><em>Note: These download links will expire in 30 days. If the link doesn't work, copy and paste it into your browser.</em></small>";

                    // Add large attachments note as a separate HTML part
                    $messageBody .= "--{$boundary}\r\n";
                    $messageBody .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";
                    $messageBody .= $largeAttachmentsHtml . "\r\n\r\n";
                }
            }

            // Close the multipart boundary
            $messageBody .= "--{$boundary}--";

            // ------------------ Build final message ------------------
            $fullMessage = $headers . $messageBody;

            // ------------------ Send via Gmail API ------------------
            $raw = base64_encode($fullMessage);
            $raw = str_replace(['+', '/', '='], ['-', '_', ''], $raw);

            $payload = ['raw' => $raw];
            if ($gmailThreadId) {
                $payload['threadId'] = $gmailThreadId;
            }

            // Use Http::withHeaders to ensure proper JSON encoding
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
                'Content-Type' => 'application/json',
                'Accept' => 'application/json'
            ])->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);
            $form_email = null;
            if ($request->has('from_email_address')) {
                $form_email = $request->from_email_address;
            } else if ($request->has('from_email')) {
                $form_email = $request->from_email;
            }
            if ($response->status() === 401) {
                $accessToken = self::refreshGmailToken($user, $form_email);

                logger()->info("accessToken - 2", [
                    $accessToken
                ]);
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $accessToken,
                    'Content-Type' => 'application/json',
                    'Accept' => 'application/json'
                ])->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);
            }

            if (!$response->successful()) {
                logger()->error("Gmail sendMail FAILED", [
                    'response' => $response->body(),
                    'status' => $response->status()
                ]);
                return ['success' => false];
            }

            $data = $response->json();


            // ------------------ Save metadata ------------------
            EmailLog::where('id', $emailLog->id)->update([
                'message_id'              => $data['id'],
                'thread_id'               => $data['threadId'],
                'gmail_message_header_id' => $messageIdHeader,
                'references'              => $references,
                'in_reply_to'             => $inReplyTo
            ]);

            return [
                'success'    => true,
                'message_id' => $data['id'],
                'thread_id'  => $data['threadId']
            ];
        } catch (\Throwable $e) {
            logger()->error("Gmail sendViaGmail exception: {$e->getMessage()}", [
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            return ['success' => false];
        }
    }

    private static function uploadToGoogleDriveHttp($filePath, $fileName, $mimeType, $accessToken, $user = null)
    {
        try {
            // Clean filename for UTF-8
            $fileName = self::cleanUtf8($fileName);

            // If cleaning fails, use a safe fallback
            if (empty($fileName)) {
                $fileName = 'attachment_' . time();
            }

            // First, try with the provided access token
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->attach(
                'metadata',
                json_encode([
                    'name' => $fileName,
                    'mimeType' => $mimeType
                ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'metadata.json'
            )->attach(
                'file',
                fopen($filePath, 'r'),
                $fileName
            )->post('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart');

            // If token is invalid (401), try to refresh it if user is provided
            if ($response->status() === 401 && $user) {
                logger()->info("Drive token expired, attempting to refresh...");
                $accessToken = self::refreshGmailToken($user);

                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $accessToken,
                ])->attach(
                    'metadata',
                    json_encode([
                        'name' => $fileName,
                        'mimeType' => $mimeType
                    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    'metadata.json'
                )->attach(
                    'file',
                    fopen($filePath, 'r'),
                    $fileName
                )->post('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart');
            }

            if (!$response->successful()) {
                $errorBody = $response->body();
                throw new \Exception("Drive upload failed. Status: {$response->status()}. Response: " . substr($errorBody, 0, 500));
            }

            $fileId = $response->json()["id"];

            // Make public
            $permissionResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
                'Content-Type' => 'application/json',
            ])->post("https://www.googleapis.com/drive/v3/files/{$fileId}/permissions", [
                "role" => "reader",
                "type" => "anyone"
            ]);

            if (!$permissionResponse->successful()) {
                logger()->warning("Failed to make Drive file public, but upload succeeded. File ID: {$fileId}");
            }

            return $fileId;
        } catch (\Throwable $e) {
            logger()->error("Google Drive upload error: {$e->getMessage()}");
            throw $e;
        }
    }

    private static function driveLink($fileId)
    {
        return "https://drive.google.com/file/d/{$fileId}/view";
    }

    /**
     * Upload file to local filesystem and generate secure download link
     */
    private static function uploadToLocalFilesystem($filePath, $fileName, $mimeType, $emailLogId, $tenantId, $tenantIdentifier)
    {
        try {
            // Generate unique filename
            $uniqueId = uniqid();
            $extension = pathinfo($fileName, PATHINFO_EXTENSION);
            $safeFileName = preg_replace('/[^a-zA-Z0-9\-_\.]/', '_', pathinfo($fileName, PATHINFO_FILENAME));
            $storedFileName = $safeFileName . '_' . $uniqueId . '.' . $extension;

            // Create tenant-specific directory path using identifier
            $tenantPath = 'tenant_' . $tenantIdentifier . '/' . date('Y/m/d');
            $fullPath = $tenantPath . '/' . $storedFileName;

            // Ensure directory exists
            Storage::disk('crm_attachments')->makeDirectory($tenantPath);

            // Store in crm_attachments disk with tenant path
            Storage::disk('crm_attachments')->put($fullPath, file_get_contents($filePath));

            // Generate secure download token
            $token = self::generateDownloadToken($fullPath, $emailLogId, $tenantId, $tenantIdentifier);

            // Generate absolute URL for the download link
            return url(route('attachment.download', ['token' => $token]));
        } catch (\Throwable $e) {
            logger()->error("Local filesystem upload error: {$e->getMessage()}", [
                'filePath' => $filePath,
                'fileName' => $fileName,
                'tenantIdentifier' => $tenantIdentifier
            ]);
            throw new \Exception("Failed to upload large attachment: " . $e->getMessage());
        }
    }

    /**
     * Generate secure download token for the file
     */
    private static function generateDownloadToken($filePath, $emailLogId, $tenantId, $tenantIdentifier)
    {
        $data = [
            'file' => $filePath,
            'email_log_id' => $emailLogId,
            'tenant_id' => $tenantId,
            'tenant_identifier' => $tenantIdentifier,
            'expires_at' => now()->addDays(30)->timestamp,
            'generated_at' => now()->timestamp,
        ];

        try {
            $data['ip'] = request()->ip() ?? '0.0.0.0';
        } catch (\Throwable $e) {
            $data['ip'] = '0.0.0.0';
        }

        // Encrypt the data
        $encrypted = encrypt($data);

        // URL-safe Base64
        $base64 = base64_encode($encrypted);

        // Make URL-safe: replace + / with - _ (keep padding removed)
        $token = strtr(rtrim($base64, '='), '+/', '-_');

        return $token;
    }


    private static function formatBytes($bytes, $precision = 2)
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];

        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);

        $bytes /= pow(1024, $pow);

        return round($bytes, $precision) . ' ' . $units[$pow];
    }
    // ==================== UTF-8 HELPER FUNCTIONS ====================

    /**
     * Clean and ensure UTF-8 encoding
     */
    private static function cleanUtf8($string)
    {
        if (!is_string($string)) {
            return (string) $string;
        }

        // Remove null bytes
        $string = str_replace("\0", '', $string);

        // Convert to UTF-8 if not already
        if (!mb_check_encoding($string, 'UTF-8')) {
            $string = mb_convert_encoding($string, 'UTF-8', mb_detect_encoding($string, null, true) ?: 'UTF-8');
        }

        // Remove invalid UTF-8 characters
        $string = mb_convert_encoding($string, 'UTF-8', 'UTF-8');

        // Remove control characters (except newlines, tabs, etc.)
        $string = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $string);

        return $string;
    }

    /**
     * Encode email subject with non-ASCII characters
     */
    private static function encodeSubject($subject)
    {
        // Clean subject first
        $subject = self::cleanUtf8($subject);

        if (empty($subject)) {
            return '(No Subject)';
        }

        // Check if subject contains non-ASCII characters
        if (preg_match('/[^\x00-\x7F]/', $subject)) {
            // Encode subject for RFC 2047
            return '=?UTF-8?B?' . base64_encode($subject) . '?=';
        }

        return $subject;
    }
}
