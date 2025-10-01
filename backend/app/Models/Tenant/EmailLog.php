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
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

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

        // Save attachments in media collection
        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $attachment) {
                $emailLog->addMedia($attachment)->toMediaCollection('attachments');
            }
        }

        // Find current employee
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

        // 1️⃣ Try Outlook integration
        $result = self::sendViaOutlook($user, $emailLog, $request);
        
        if ($result['success']) {
            $mailSent     = true;
            $providerUsed = Integration::PROVIDER_OUTLOOK;

            // Update message_id & thread_id for reply matching
            $emailLog->update([
                'message_id' => $result['message_id'] ?? null,
                'thread_id'  => $result['thread_id'] ?? null,
            ]);
        }

        // 2️⃣ Fallback: Laravel Mail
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
            'contact_id' => $request->contact_id, // ✅ store contact id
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

            // Prepare attachments
            $attachments = [];
            if ($request->hasFile('attachments') && is_array($request->attachments)) {
                foreach ($request->attachments as $attachment) {
                    $attachments[] = [
                        '@odata.type'  => '#microsoft.graph.fileAttachment',
                        'name'         => $attachment->getClientOriginalName(),
                        'contentBytes' => base64_encode(file_get_contents($attachment->getRealPath())),
                    ];
                }
            }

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

            // Send mail
            $response = Http::withToken($accessToken)
                ->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);
                

            // 🔄 If token expired, refresh & retry once
            if ($response->status() === 401) {
                $accessToken = self::refreshAccessToken($integration);
                $response = Http::withToken($accessToken)
                    ->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);
            }

            if (!$response->successful()) {
                logger()->error("Outlook sendMail failed", ['response' => $response->json()]);
                return ['success' => false];
            }

            // Fetch last sent mail to get messageId + threadId
            $sentMessage = Http::withToken($accessToken)
                ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
                ->json();
                

            $msg = $sentMessage['value'][0] ?? null;

            return [
                'success'    => true,
                'message_id' => $msg['internetMessageId'] ?? null,
                'thread_id'  => $msg['conversationId'] ?? null,
            ];
        } catch (\Throwable $e) {
            logger()->error("Outlook sendViaOutlook exception: " . $e->getMessage());
            return ['success' => false];
        }
    }

    private static function refreshAccessToken($integration)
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
                return null;
            }

            return Integration::PROVIDER_GMAIL;
        }

        return Integration::PROVIDER_OUTLOOK;
    }
}
