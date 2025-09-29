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
        $user = auth()->user();

        if (!empty($user->email)) {
            $user = Employee::where('work_email', $user->email)->first();
        } elseif (!empty($user->work_email)) {
            $user = Employee::where('work_email', $user->work_email)->first();
        }else{
            $user = Employee::first();
        }

        $agentEmail   = $user?->work_email;
        $adminEmail   = config('mail.from.address');
        $replyToEmail = $agentEmail ?: $adminEmail;
       // $replyToEmail='nirmalgoswami247@gmail.com';
        
        Mail::to($emailLog->to_email)
            ->cc($emailLog->cc ?? [])
            ->bcc($emailLog->bcc ?? [])
            ->send(new EmailMailable(
                $emailLog, $replyToEmail
            ));

        // 1️⃣ Try Outlook Integration
        $integration = Integration::on('tenant')
            ->where('provider', 'outlook')
            ->where('key', 'config')
            ->where('master_id', $user?->id)
            ->first();

        $sentViaOutlook = false;

        if ($integration) {
            $config      = json_decode($integration->value, true);
            $accessToken = $config['access_token'];

            // Prepare attachments for Graph API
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

            // Build Graph API payload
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

            // Send via Microsoft Graph
            $graphResponse = Http::withToken($accessToken)
                ->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);

            if ($graphResponse->successful()) {
                $sentViaOutlook = true;
            }
        }

        // 2️⃣ Fallback: Default Laravel Mail if Outlook not connected or failed
        if (!$sentViaOutlook) {
            Mail::to($emailLog->to_email)
                ->cc($emailLog->cc ?? [])
                ->bcc($emailLog->bcc ?? [])
                ->send(new EmailMailable($emailLog, $replyToEmail));
        }

        // Update email log status
        self::disableAuditing();
        $emailLog->update([
            'sent_at' => now(),
            'status'  => self::STATUS_SENT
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
        auditRelationChange($emailLog, 'created', "email", null, 'Email sent', false);

        return $emailLog;
    }

    public function updateFromRequest(UpdateEmailLogStatusRequest $request)
    {
        $this->update($request->getEmailLogPayload());

        $this->contact->updateContactUpdatedAt();

        return $this;
    }
}
