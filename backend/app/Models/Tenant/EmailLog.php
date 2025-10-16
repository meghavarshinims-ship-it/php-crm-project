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
                        'thread_id'  => $result['thread_id'] ?? null,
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
    private static function sendViaGmail($user, $emailLog, $request, $integration)
    {
        try {
            // $config      = json_decode($integration->value, true);
            // dd($config);
            $accessToken = $integration->access_token;

            // Build raw RFC822 email
            $boundary = uniqid(rand(), true);
            $headers  = "From: {$user->work_email}\r\n";
            $headers .= "To: {$emailLog->to_email}\r\n";
            $headers .= "Subject: {$emailLog->subject}\r\n";
            $headers .= "MIME-Version: 1.0\r\n";
            $headers .= "Content-Type: multipart/mixed; boundary=\"$boundary\"\r\n\r\n";

            $body  = "--$boundary\r\n";
            $body .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";
            $body .= $emailLog->body . "\r\n\r\n";

            // Attachments
            $mediaItems = $emailLog->getMedia('attachments');
            foreach ($mediaItems as $attachment) {
                $fileContent = base64_encode(file_get_contents($attachment->getPath()));
                $body .= "--$boundary\r\n";
                $body .= "Content-Type: {$attachment->mime_type}; name=\"{$attachment->file_name}\"\r\n";
                $body .= "Content-Disposition: attachment; filename=\"{$attachment->file_name}\"\r\n";
                $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
                $body .= chunk_split($fileContent) . "\r\n";
            }

            $body .= "--$boundary--";

            $rawMessage = base64_encode($headers . $body);
            $rawMessage = str_replace(['+', '/', '='], ['-', '_', ''], $rawMessage); // URL safe base64

            $payload = ['raw' => $rawMessage];

            $response = Http::withToken($accessToken)
                ->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);

            if ($response->status() === 401) {
                $accessToken = self::refreshGmailToken($user);
                $response = Http::withToken($accessToken)
                    ->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);
            }

            if (!$response->successful()) {
                logger()->error("Gmail sendMail failed", ['response' => $response->json()]);
                return ['success' => false];
            }

            $data = $response->json();

            return [
                'success'    => true,
                'message_id' => $data['id'] ?? null,
                'thread_id'  => $data['threadId'] ?? null,
            ];
        } catch (\Throwable $e) {
            logger()->error("Gmail sendViaGmail exception: " . $e->getMessage());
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
                    'response' => $response->json(),
                    'user_id' => $user?->id
                ]);
                throw new \Exception("Failed to refresh Gmail token: HTTP " . $response->status());
            }
    
            $tokenResponse = $response->json();
    
            if (!isset($tokenResponse['access_token'])) {
                logger()->error("Gmail token refresh response missing access_token", [
                    'response' => $tokenResponse,
                    'user_id' => $user?->id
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
    
            logger()->info("Gmail token refreshed successfully", [
                'user_id' => $user?->id,
                'expires_in' => $tokenResponse['expires_in'] ?? 'unknown'
            ]);
    
            return $tokenResponse['access_token'];
    
        } catch (\Throwable $e) {
            logger()->error("Gmail token refresh failed", [
                'user_id' => $user?->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    private static function sendViaOutlook($user, $emailLog, $request)
    {
        $integration = Integration::where('provider', 'outlook')
            ->where('key', 'config')
            ->where('master_id', $user?->id)
            ->first();

        if (!$integration) {
            return ['success' => false];
        }

        try {
            $config      = json_decode($integration->value, true);
            $accessToken = $config['access_token'];

            $mediaItems  = $emailLog->getMedia('attachments');

            // Separate small vs big files
            $attachments = [];
            $bigFiles    = [];

            foreach ($mediaItems as $attachment) {
                if ($attachment->size > 4194304) { // <= 4MB
                    $bigFiles[] = $attachment;
                } else {
                    $attachments[] = [
                        '@odata.type'  => '#microsoft.graph.fileAttachment',
                        'name'         => $attachment->file_name,
                        'contentBytes' => base64_encode(file_get_contents($attachment->getPath())),
                    ];
                }
            }
            

            $messageId = null;
            $threadId  = null;
            $response  = null;

            // --- Case 1: Small attachments only ---
            if (empty($bigFiles)) {
                $payload = [
                    'message' => [
                        'subject' => $emailLog->subject,
                        'body' => [
                            'contentType' => 'HTML',
                            'content'     => $emailLog->body,
                        ],
                        'toRecipients' => [
                            ['emailAddress' => ['address' => $emailLog->to_email]],
                        ],
                        'ccRecipients' => collect($emailLog->cc ?? [])->map(fn($cc) => [
                            'emailAddress' => ['address' => $cc]
                        ])->values()->toArray(),
                        'bccRecipients' => collect($emailLog->bcc ?? [])->map(fn($bcc) => [
                            'emailAddress' => ['address' => $bcc]
                        ])->values()->toArray(),
                        'attachments' => $attachments,
                    ],
                    'saveToSentItems' => true,
                ];

                $response = Http::withToken($accessToken)
                    ->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);

                // Refresh token if expired
                if ($response->status() === 401) {
                    $accessToken = self::refreshAccessToken($integration);
                    $response = Http::withToken($accessToken)
                        ->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);
                }

                if ($response->successful()) {
                    $sentMessage = Http::withToken($accessToken)
                        ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
                        ->json();

                    $msg = $sentMessage['value'][0] ?? null;
                    $messageId = $msg['internetMessageId'] ?? null;
                    $threadId  = $msg['conversationId'] ?? null;
                }
            } else {
                // --- Case 2: Large attachments (use upload session) ---
                $draftPayload = [
                    'subject' => $emailLog->subject,
                    'body' => [
                        'contentType' => 'HTML',
                        'content'     => $emailLog->body,
                    ],
                    'toRecipients' => [
                        ['emailAddress' => ['address' => $emailLog->to_email]],
                    ],
                    'ccRecipients' => collect($emailLog->cc ?? [])->map(fn($cc) => [
                        'emailAddress' => ['address' => $cc]
                    ])->values()->toArray(),
                    'bccRecipients' => collect($emailLog->bcc ?? [])->map(fn($bcc) => [
                        'emailAddress' => ['address' => $bcc]
                    ])->values()->toArray(),
                ];

                $draft = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/messages", $draftPayload)
                    ->json();

                $draftId = $draft['id'] ?? null;
                if (!$draftId) {
                    return ['success' => false];
                }

                foreach ($bigFiles as $file) {
                    $uploadSession = Http::withToken($accessToken)
                        ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/attachments/createUploadSession", [
                            "AttachmentItem" => [
                                "attachmentType" => "file",
                                "name" => $file->file_name,
                                "size" => $file->size
                            ]
                        ])->json();

                    if (empty($uploadSession['uploadUrl'])) {
                        return ['success' => false];
                    }

                    $uploadUrl = $uploadSession['uploadUrl'];

                    $filePath = $file->getPath();
                    $handle   = fopen($filePath, 'rb');
                    $fileSize = filesize($filePath);
                    $chunkSize = 3276800; // 3.2 MB
                    $bytesRead = 0;

                    while (!feof($handle)) {
                        $chunk = fread($handle, $chunkSize);
                        $start = $bytesRead;
                        $end   = $bytesRead + strlen($chunk) - 1;
                        $bytesRead += strlen($chunk);

                        $chunkResponse = Http::withBody($chunk, 'application/octet-stream')
                            ->withHeaders([
                                'Content-Length' => strlen($chunk),
                                'Content-Range'  => "bytes {$start}-{$end}/{$fileSize}",
                            ])
                            ->put($uploadUrl);

                        if (!$chunkResponse->successful() && $chunkResponse->status() !== 201 && $chunkResponse->status() !== 202) {
                            fclose($handle);
                            logger()->error("Outlook upload chunk failed", ['response' => $chunkResponse->json()]);
                            return ['success' => false];
                        }
                    }

                    fclose($handle);
                }

                // Send Draft
                $response = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/messages/{$draftId}/send");

                if ($response->successful()) {
                    // You already have draftId, fetch full message
                    $sentMessage = Http::withToken($accessToken)
                        ->get("https://graph.microsoft.com/v1.0/me/messages/{$draftId}")
                        ->json();

                    $messageId = $sentMessage['internetMessageId'] ?? null;
                    $threadId  = $sentMessage['conversationId'] ?? null;
                }
            }

            if (!$response || !$response->successful()) {
                logger()->error("Outlook sendMail failed", ['response' => $response?->json()]);
                return ['success' => false];
            }

            return [
                'success'    => true,
                'message_id' => $messageId,
                'thread_id'  => $threadId,
            ];
        } catch (\Throwable $e) {
            logger()->error("Outlook sendViaOutlook exception: " . $e->getMessage());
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
}
