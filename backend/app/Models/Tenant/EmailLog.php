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
        'is_favorite' => 'boolean',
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

        // Attachments handling (unchanged)
        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $attachment) {
                $emailLog->addMedia($attachment)->toMediaCollection('attachments');
            }
        }

        $user = $request->user();

        if (!empty($user->email)) {
            $user = Employee::where('work_email', $user->email)->first();
        } elseif (!empty($user->work_email)) {
            $user = Employee::where('work_email', $user->work_email)->first();
        } else {
            $user = Employee::first();
        }

        $agentEmail   = $user?->work_email;
        $adminEmail   = config('mail.from.address');
        $replyToEmail = $agentEmail ?: $adminEmail;

        $providerUsed = 'system';
        $mailSent     = false;
        if(isset($request->from_email_address)&&(!empty($request->from_email_address))){
            $checkIntegration = Integration::where('account_identifier', 'email')
                    ->where('master_id', $user?->id)
                    ->where('connected_account', $request->from_email_address)
                    ->first();
            if($checkIntegration){ 
                if (preg_match('/^outlook(?:-\d+)?$/', $checkIntegration->provider)) {
                    $result = self::sendViaOutlook($user, $emailLog, $request);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $checkIntegration->provider;
                        self::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'references' => $result['references'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                            'mail_user_id'=>$result['mail_user_id'] ?? null,
                        ]);
                        self::enableAuditing();
                    }
                    
                } else if (preg_match('/^gmail(?:-\d+)?$/', $checkIntegration->provider)) {
                    $gmailIntegration = Integration::where('account_identifier', 'email')
                    ->where('connected_account', $request->from_email_address)
                    ->where('key', 'access_token')
                    ->where('master_id', $user?->id)
                    ->first();
                    $result = self::sendViaGmail($user, $emailLog, $request, $gmailIntegration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $checkIntegration->provider;
                        self::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                        ]);
                        self::enableAuditing();
                    }
                }
            }else{
                // Add audit log
                auditRelationChange($emailLog, 'created', "email", null, "Account not connected", false);

                return $emailLog;
            }
        }else{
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

            // ✅ 2️⃣ Outlook
            if (!$mailSent) {
                $outlookIntegration = Integration::where('provider', Integration::PROVIDER_OUTLOOK)
                    ->where('key', 'config')
                    ->where('master_id', $user?->id)
                    ->first();
            
                if ($outlookIntegration) {
                    
                    $result = self::sendViaOutlook($user, $emailLog, $request);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = Integration::PROVIDER_OUTLOOK;
                        self::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'references' => $result['references'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                            'mail_user_id'=>$result['mail_user_id'] ?? null,
                        ]);
                        self::enableAuditing();
                    }
                }
            }
            

            // ✅ 3️⃣ Gmail
            if (!$mailSent) {
                $gmailIntegration = Integration::where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', 'access_token')
                    ->where('master_id', $user?->id)
                    ->first();

                if ($gmailIntegration) {
                    $result = self::sendViaGmail($user, $emailLog, $request, $gmailIntegration);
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
                Mail::to($emailLog->to_email)
                    ->cc($emailLog->cc ?? [])
                    ->bcc($emailLog->bcc ?? [])
                    ->send(new EmailMailable($emailLog, $replyToEmail));

                $providerUsed = 'system';
            }
        }
        

        // Update email log
        self::disableAuditing();
        $emailLog->update([
            'sent_at'    => now(),
            'status'     => self::STATUS_SENT,
            'contact_id' => $request->contact_id,
            'provider'   => $providerUsed,
        ]);
        self::enableAuditing();

        // Update contact "last updated" timestamp
        $contact = Contact::find($request->contact_id);
        if ($contact) {
            $contact->disableAuditing();
            $contact->updateContactUpdatedAt();
            $contact->enableAuditing();
        }

        // Add audit log
        auditRelationChange($emailLog, 'created', "email", null, "Email sent via {$providerUsed}", false);

        return $emailLog;
    }

    private static function sendViaSendGrid($emailLog, $replyToEmail, $integration)
    {
        try {
            // Dynamically apply SendGrid SMTP settings from Integration value
            $config = json_decode($integration->value, true);

            \Config::set([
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
        Log::info("GMAIL RAW RESPONSE", [$resp->json()]);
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
        $resp = Http::withToken($accessToken)->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$gmailApiMessageId}",
             [
                'format' => 'full',
               // 'metadataHeaders' => 'Message-ID,In-Reply-To,References'
            ]
        );
        
        
        if (!$resp->successful()) {
            
            return [null, null, null];
        }
    
        $message = $resp->json();
        
        $headers = $message['payload']['headers'] ?? [];
    
        $messageIdHeader = null;
        $inReplyTo = null;
        $references = null;
    
        foreach ($headers as $header) {
            Log::info('Response Data1', [$header['name']]);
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
           
             Log::info('$accessToken', [$accessToken]);
            // $accessToken = 'ya29.a0ATi6K2sYXjC386CmwLFc-tHiAofRjbq9zU7cvxtBuJs11YdmQNl66a3_WrARAWB5K43DaSn5ctWUHBlKF0K6Kv2hewrbwEv22mLqgbq8tp1kOKn6HL9Qfk7TPFk6SEgWKBBLVwhTSNyST3ni_PC7yofd0Y7zi58Tp1eRLnP968K0fZzvL7t-Uk8PAP1v05QOiDFnJJiPaCgYKARgSARASFQHGX2MiMsI9om4Pj2bCUlaENJKEEA0207';
            $id = $emailLog->id;
            $gmailThreadId = "";
            $emailLog1 = EmailLog::where('id', $request->parent_id)->first();
            if(!empty($emailLog1)){
                $gmailApiMessageId = $emailLog1->message_id;
                $gmailThreadId     = $emailLog1->thread_id;
                $messageIdHeader   = $emailLog1->gmail_message_header_id; // REAL message-id header
                
                $ret_d =
                    self::fetchThreadHeaders($accessToken, $gmailApiMessageId);
                $messageIdHeader = $ret_d[0] ?? null;
                $inReplyTo = $ret_d[1] ?? null;
                $references = $ret_d[2] ?? null;
                Log::info('$messageIdHeaderss', [$messageIdHeader]);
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
            Log::info('$response response', [$response]);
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
                'gmail_message_header_id' => isset($messageIdHeader)?$messageIdHeader:null,
                'references'              => isset($references)?$references:null,
                'in_reply_to'             => isset($inReplyTo)?$inReplyTo:null
            ]);
    
            return [
                'success'    => true,
                'message_id' => $data['id'],
                'thread_id'  => $data['threadId']
            ];
    
        } catch (\Throwable $e) {
            logger()->error("Gmail sendViaGmail exception: " . $e->getMessage()." ".$e->getLine());
            return ['success' => false];
        }
    }






    /**
     * Refresh Gmail Access Token
     */
    private static function refreshGmailToken($user)
    {
        try {
            // Get refresh token integration
            $refreshTokenIntegration = Integration::where('provider', 'gmail')
                ->where('key', 'refresh_token')
                ->where('master_id', $user?->id)
                ->first();
    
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

    // private static function sendViaOutlook($user, $emailLog, $request)
    // {
    //     $integration = Integration::where('provider', 'outlook')
    //         ->where('key', 'config')
    //         ->where('master_id', $user?->id)
    //         ->first();
    
    //     if (!$integration) {
    //         return ['success' => false];
    //     }
     
    //     try {
    //         $config = json_decode($integration->value, true);
            
    //         $accessToken = $config['access_token'];
    //         $mediaItems = $emailLog->getMedia('attachments');
    //         $attachments = [];
    
    //         foreach ($mediaItems as $attachment) {
    //             if ($attachment->size <= 4194304) { // ≤ 4MB
    //                 $attachments[] = [
    //                     '@odata.type'  => '#microsoft.graph.fileAttachment',
    //                     'name'         => $attachment->file_name,
    //                     'contentBytes' => base64_encode(file_get_contents($attachment->getPath())),
    //                 ];
    //             }
    //         }
    
    //         $messageId = null;
    //         $threadId  = null;
    
    //         // 🧠 Detect if this is a reply
    //         $parent = null;
    //         if (!empty($emailLog->in_reply_to)) {
    //             $parent = self::where('message_id', $emailLog->in_reply_to)->first();
    //         } elseif (!empty($emailLog->parent_id)) {
    //             $parent = self::find($emailLog->parent_id);
    //         }
    
    //         $graphMessageId = $parent?->references; // Graph internal ID from webhook
    //         $graphMessageId = rawurlencode($graphMessageId);
    //         $mail_user_id = $parent?->mail_user_id;
    //         if (!empty($graphMessageId)) {
    //             /**
    //              * ✅ Reply using Microsoft Graph’s native reply flow
    //              * This automatically preserves conversationId & threading.
    //              */
    //             // Step 1: Create a reply draft
    //             $createReply = Http::withToken($accessToken)
    //             ->post("https://graph.microsoft.com/v1.0/me/messages/{$graphMessageId}/createReply")
    //             ->json();
            
    //             Log::info('createReply response', $createReply);
    //             $mailuserId = $mail_user_id;
    //             // $createReply = Http::withToken($accessToken)
    //             // ->post("https://graph.microsoft.com/v1.0/users/{$mailuserId}/messages/{$graphMessageId}/createReply")
    //             // ->json();
    //             $draftId = $createReply['id'] ?? null;
    //             Log::info('Draft Id',[$draftId, $graphMessageId]);
    //             if (!$draftId) {
    //                 logger()->error('Outlook reply send failed', [$mailuserId,$draftId,'https://graph.microsoft.com/v1.0/users/1/messages/dr/send']);
    //                 throw new \Exception("Failed to create Outlook reply draft");
    //             }
    
    //             // Step 2: Update draft with our content + attachments
    //             $updatePayload = [
    //                 'body' => [
    //                     'contentType' => 'HTML',
    //                     'content' => $emailLog->body,
    //                 ],
    //                 'attachments' => $attachments,
    //             ];
    
    //             Http::withToken($accessToken)
    //             ->patch("https://graph.microsoft.com/v1.0/users/{$mailuserId}/messages/{$draftId}", $updatePayload);
    
    //             // Step 3: Send it
    //             $sendResponse = Http::withToken($accessToken)
    //             ->post("https://graph.microsoft.com/v1.0/users/{$mailuserId}/messages/{$draftId}/send");
    
    //             if ($sendResponse->status() === 401) {
    //                 $accessToken = self::refreshAccessToken($integration);
    //                 $sendResponse = Http::withToken($accessToken)
    //                     ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");
    //             }
    
    //             if ($sendResponse->successful()) {
    //                 // Fetch sent message metadata
    //                 $sentMessage = Http::withToken($accessToken)
    //                     ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
    //                     ->json();
    
    //                 $msg = $sentMessage['value'][0] ?? null;
    
    //                 return [
    //                     'success' => true,
    //                     'message_id' => $msg['internetMessageId'] ?? null,
    //                     'references' => $msg['id'] ?? null,
    //                     'thread_id'  => $msg['conversationId'] ?? null,
    //                 ];
    //             }
    
    //             logger()->error('Outlook reply send failed', ['response' => $sendResponse->json(),$mailuserId,$draftId,'https://graph.microsoft.com/v1.0/users/1/messages/dr/send']);
    //             return ['success' => false];
    //         }
    
    //         /**
    //          * ✅ Fallback: new email (not a reply)
    //          */
    //         $payload = [
    //             'message' => [
    //                 'subject' => $emailLog->subject,
    //                 'body' => [
    //                     'contentType' => 'HTML',
    //                     'content' => $emailLog->body,
    //                 ],
    //                 'toRecipients' => [
    //                     ['emailAddress' => ['address' => $emailLog->to_email]],
    //                 ],
    //                 'attachments' => $attachments,
    //             ],
    //             'saveToSentItems' => true,
    //         ];
    
    //         $response = Http::withToken($accessToken)
    //             ->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);
    
    //         if ($response->status() === 401) {
    //             $accessToken = self::refreshAccessToken($integration);
    //             $response = Http::withToken($accessToken)
    //                 ->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);
    //         }
    
    //         if ($response->successful()) {
    //             $userResponse = Http::withToken($accessToken)->get('https://graph.microsoft.com/v1.0/me');
    //             $mailUserId = null;
    //             if ($userResponse->successful()) {
    //                 $userData = $userResponse->json();
    //                 $mailUserId = $userData['id'] ?? null; // ← Your mail user ID (GUID)
    //             }
    //             $sentMessage = Http::withToken($accessToken)
    //                 ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
    //                 ->json();
    
    //             $msg = $sentMessage['value'][0] ?? null;
    
    //             return [
    //                 'success' => true,
    //                 'message_id' => $msg['internetMessageId'] ?? null,
    //                 'references' => $msg['id'] ?? null,
    //                 'thread_id'  => $msg['conversationId'] ?? null,
    //                 'mail_user_id'=> $mailUserId
    //             ];
    //         }
    
    //         logger()->error('Outlook sendMail failed', ['response' => $response->json()]);
    //         return ['success' => false];
    
    //     } catch (\Throwable $e) {
    //         logger()->error("Outlook sendViaOutlook exception: " . $e->getMessage()." , Line".$e->getLine());
    //         return ['success' => false];
    //     }
    // }
    public static function cleanOutlookHtml($html) {

        // Fix missing quote indentation
        $html = preg_replace('/<blockquote/i', '<blockquote style="border-left:2px solid #ccc;margin-left:10px;padding-left:10px;"', $html);
    
        // Remove hidden Outlook tags
        $html = preg_replace('/<o:p>.*?<\/o:p>/i', '', $html);
    
        // Remove MS office span tags
        $html = preg_replace('/<span[^>]*mso[^>]*>.*?<\/span>/i', '', $html);
    
        // Normalize font
        $html = '<div style="font-family:Segoe UI,Arial;font-size:14px;">' . $html . '</div>';
    
        return $html;
    }

    private static function sendViaOutlook($user, $emailLog, $request)
    {
        if(isset($request->from_email_address)&&(!empty($request->from_email_address))){
            $integration = Integration::where('connected_account', $request->from_email_address)
            ->where('master_id', $user?->id)
            ->where('connected_account', $request->from_email_address)
            ->first();
        }else{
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
                }else{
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
            $status = $parent?->status;
            Log::info('parent_id', [$emailLog->parent_id,$graphMessageId]);
            // ----------------------------------------------------
            // REPLY MODE
            // ----------------------------------------------------
            // if (strtolower($status) === 'sent') {

            //     $internetId = addslashes($parent->message_id);

            //     $url = "https://graph.microsoft.com/v1.0/me/messages?\$filter=internetMessageId eq '{$internetId}'";
                
            //     $lookup = Http::withToken($accessToken)->get($url)->json();
            
            //     if (empty($lookup['value']) || empty($lookup['value'][0])) {
            //         Log::error("Message not found using internetMessageId", [$url, $lookup]);
            //         return ['success' => false, 'error' => 'Message not found in mailbox'];
            //     }
            //     $message = $lookup['value'][0];
            //     $graphMessageId = $message['id'];                 
            //     Log::info('parent_id', [$emailLog->parent_id,$graphMessageId]);
            //     $conversationId = $message['conversationId'];
            // }
            if (!empty($graphMessageId)) {
                
                // STEP 1: Create a reply draft
                $createReply = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/messages/{$graphMessageId}/createReply")
                    ->json();
    
                Log::info('Outlook createReply response', $createReply);
    
                $draftId = $createReply['id'] ?? null;
                 // STEP 2: Fetch Outlook auto-generated reply body
                $draftData = Http::withToken($accessToken)
                    ->get("https://graph.microsoft.com/v1.0/me/messages/{$draftId}")
                    ->json();
            
                // THIS MUST BE DEFINED BEFORE USING IT
                $outlookReplyHtml = $draftData['body']['content'] ?? '';
                if (!$draftId) {
                    logger()->error('Outlook reply failed during draft creation', [$graphMessageId, $createReply]);
                    return ['success' => false];
                }
                
                $emailLog->body = $request->current_body;
                $mergedBody = self::cleanOutlookHtml("
                <div>{$emailLog->body}</div>
                <br><br>
                {$outlookReplyHtml}
            ");
                // STEP 2: Update draft with body & attachments
                $updatePayload = [
                    'body' => [
                        'contentType' => 'HTML',
                        'content' => $mergedBody,
                    ],
                    'attachments' => $attachments,
                ];
    
                Http::withToken($accessToken)
                    ->patch("https://graph.microsoft.com/v1.0/me/messages/{$draftId}", $updatePayload);
    
                // STEP 3: Send the reply
                $sendResponse = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");
    
                // Refresh token if expired
                if ($sendResponse->status() === 401) {
                    $accessToken = self::refreshAccessToken($integration);
                    $sendResponse = Http::withToken($accessToken)
                        ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");
                }
    
                if (!$sendResponse->successful()) {
                    logger()->error('Outlook reply send failed', ['response' => $sendResponse->json()]);
                    return ['success' => false];
                }
    
                // Fetch sent message metadata
                $sentMessage = Http::withToken($accessToken)
                    ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
                    ->json();
    
                $msg = $sentMessage['value'][0] ?? null;
    
                return [
                    'success' => true,
                    'message_id' => $msg['internetMessageId'] ?? null,
                    'references' => $msg['id'] ?? null,
                    'thread_id'  => $msg['conversationId'] ?? null,
                ];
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
    
            return [
                'success' => true,
                'message_id' => $msg['internetMessageId'] ?? null,
                'references' => $msg['id'] ?? null,
                'thread_id'  => $msg['conversationId'] ?? null,
                'mail_user_id' => $mailUserId,
            ];
    
        } catch (\Throwable $e) {
            logger()->error("Outlook sendViaOutlook exception: {$e->getMessage()} on line {$e->getLine()}");
            return ['success' => false];
        }
    }

    // private static function sendViaOutlook($user, $emailLog, $request)
    // {
    //     $integration = Integration::where('provider', 'outlook')
    //         ->where('key', 'config')
    //         ->where('master_id', $user?->id)
    //         ->first();
    
    //     if (!$integration) {
    //         return ['success' => false];
    //     }
    
    //     try {
    //         $config = json_decode($integration->value, true);
    //         $accessToken = $config['access_token'];
    
    //         // -------------------------------
    //         // Attachments (≤ 4MB)
    //         // -------------------------------
    //         $attachments = [];
    //         foreach ($emailLog->getMedia('attachments') as $attachment) {
    //             if ($attachment->size <= 4194304) {
    //                 $attachments[] = [
    //                     '@odata.type'  => '#microsoft.graph.fileAttachment',
    //                     'name'         => $attachment->file_name,
    //                     'contentBytes' => base64_encode(file_get_contents($attachment->getPath())),
    //                 ];
    //             }
    //         }
    
    //         // ----------------------------------------------------
    //         // Detect parent email entry
    //         // ----------------------------------------------------
    //         $parent = null;
    
    //         if (!empty($emailLog->in_reply_to)) {
    //             $parent = self::where('message_id', $emailLog->in_reply_to)->first();
    //         } elseif (!empty($emailLog->parent_id)) {
    //             $parent = self::find($emailLog->parent_id);
    //         }
    
    //         $graphMessageId = $parent?->references; // internal Graph ID
    //         $status = $parent?->status; // internal Graph ID
            
    //         // ----------------------------------------------------
            
    
    
    //         // ----------------------------------------------------
    //         // REPLY MODE
    //         // ----------------------------------------------------
    //         if (!empty($graphMessageId)) {
    
    //             // STEP 1: Create reply draft
    //             $createReply = Http::withToken($accessToken)
    //                 ->post("https://graph.microsoft.com/v1.0/me/messages/{$graphMessageId}/createReply")
    //                 ->json();
    
    //             $draftId = $createReply['id'] ?? null;
    
    //             if (!$draftId) {
    //                 logger()->error('Reply draft creation failed', ['response' => $createReply]);
    //                 return ['success' => false];
    //             }
    
    //             // STEP 2: Fetch Outlook reply template
    //             $draftData = Http::withToken($accessToken)
    //                 ->get("https://graph.microsoft.com/v1.0/me/messages/{$draftId}")
    //                 ->json();
    
    //             $outlookReplyHtml = $draftData['body']['content'] ?? '';
    
    //             // Clean + format user's reply text
    //             $cleanUserBody = self::cleanOutlookHtml($request->current_body);
    
    //             // STEP 3: Merge user's reply + Outlook quote
    //             $mergedBody =
    //                 "<div>{$cleanUserBody}</div>" .
    //                 "<br><br>" .
    //                 $outlookReplyHtml;
    
    //             // STEP 4: Patch draft
    //             $updatePayload = [
    //                 'body' => [
    //                     'contentType' => 'HTML',
    //                     'content' => $mergedBody,
    //                 ],
    //                 'attachments' => $attachments,
    //             ];
    
    //             Http::withToken($accessToken)
    //                 ->patch("https://graph.microsoft.com/v1.0/me/messages/{$draftId}", $updatePayload);
    
    //             // STEP 5: Send final reply
    //             $sendResponse = Http::withToken($accessToken)
    //                 ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");
    
    //             if ($sendResponse->status() === 401) {
    //                 $accessToken = self::refreshAccessToken($integration);
    //                 $sendResponse = Http::withToken($accessToken)
    //                     ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");
    //             }
    
    //             if (!$sendResponse->successful()) {
    //                 logger()->error('Reply send failed', ['response' => $sendResponse->json()]);
    //                 return ['success' => false];
    //             }
    
    //             // STEP 6: Retrieve final sent reply metadata
    //             $sentMessage = Http::withToken($accessToken)
    //                 ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
    //                 ->json();
    
    //             $msg = $sentMessage['value'][0] ?? null;
    
    //             return [
    //                 'success'     => true,
    //                 'message_id'  => $msg['internetMessageId'] ?? null,
    //                 'references'  => $msg['id'] ?? null,
    //                 'thread_id'   => $msg['conversationId'] ?? null,
    //             ];
    //         }
    
    
    //         // ----------------------------------------------------
    //         // NEW EMAIL MODE
    //         // ----------------------------------------------------
    //         $payload = [
    //             'message' => [
    //                 'subject' => $emailLog->subject,
    //                 'body' => [
    //                     'contentType' => 'HTML',
    //                     'content' => $emailLog->body,
    //                 ],
    //                 'toRecipients' => [
    //                     ['emailAddress' => ['address' => $emailLog->to_email]],
    //                 ],
    //                 'attachments' => $attachments,
    //             ],
    //             'saveToSentItems' => true,
    //         ];
    
    //         $response = Http::withToken($accessToken)
    //             ->post("https://graph.microsoft.com/v1.0/me/sendMail", $payload);
    
    //         if ($response->status() === 401) {
    //             $accessToken = self::refreshAccessToken($integration);
    //             $response = Http::withToken($accessToken)
    //                 ->post("https://graph.microsoft.com/v1.0/me/sendMail", $payload);
    //         }
    
    //         if (!$response->successful()) {
    //             logger()->error('Outlook sendMail failed', ['response' => $response->json()]);
    //             return ['success' => false];
    //         }
    
    //         // Fetch sent metadata
    //         $sentMessage = Http::withToken($accessToken)
    //             ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
    //             ->json();
    
    //         $msg = $sentMessage['value'][0] ?? null;
    
    //         return [
    //             'success'     => true,
    //             'message_id'  => $msg['internetMessageId'] ?? null,
    //             'references'  => $msg['id'] ?? null,
    //             'thread_id'   => $msg['conversationId'] ?? null,
    //         ];
    
    //     } catch (\Throwable $e) {
    //         logger()->error("Outlook sendViaOutlook exception: {$e->getMessage()} on line {$e->getLine()}");
    //         return ['success' => false];
    //     }
    // }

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
    }

    private static function sendViaGmail($user, $emailLog, $request, $integration)
    {
        try {
            $accessToken = $integration->value;
    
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
                }
            }
    
            // ------------------ Build RFC822 email ------------------
            $boundary = uniqid("hub_", true);
    
            $headers  = "From: {$user->work_email}\r\n";
            $headers .= "To: {$emailLog->to_email}\r\n";
    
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
            
            // // Method 2: Get from query parameter (tenantname - for email tracking)
            // if (!$tenantIdentifier && $request->has('tenantname')) {
            //     $tenantIdentifier = $request->input('tenantname');
            //     $company = Company::on('mysql')->where('identifier', $tenantIdentifier)->first();
            //     if ($company) {
            //         $tenantId = $company->id;
            //     }
            // }
            
            // // Method 3: Get from user's company relationship
            // if (!$tenantIdentifier && $user && $user->company_id) {
            //     $company = Company::on('mysql')->find($user->company_id);
            //     if ($company) {
            //         $tenantId = $company->id;
            //         $tenantIdentifier = $company->identifier;
            //     }
            // }
            
            // // Method 4: Get from emailLog
            // if (!$tenantIdentifier && $emailLog && $emailLog->company_id) {
            //     $company = Company::on('mysql')->find($emailLog->company_id);
            //     if ($company) {
            //         $tenantId = $company->id;
            //         $tenantIdentifier = $company->identifier;
            //     }
            // }
    
            if (!$tenantIdentifier || !$company) {
                logger()->warning("Tenant context not found for large attachments", [
                    'user_id' => $user->id ?? null,
                    'email_log_id' => $emailLog->id ?? null,
                    'x-tenant_header' => $request->header('x-tenant'),
                    'tenantname_param' => $request->input('tenantname')
                ]);
            }
    
            // Process regular attachments
            foreach ($emailLog->getMedia('attachments') as $attachment) {
                $path     = $attachment->getPath();
                $fileName = $attachment->file_name;
                $mime     = $attachment->mime_type;
                $size     = filesize($path);
    
                // Clean filename for UTF-8
                $fileName = self::cleanUtf8($fileName);
    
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
    
            if ($response->status() === 401) {
                $accessToken = self::refreshGmailToken($user);
    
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
