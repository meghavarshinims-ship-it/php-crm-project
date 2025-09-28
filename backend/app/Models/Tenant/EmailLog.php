<?php

namespace App\Models\Tenant;

use App\Builders\EmailLogBuilder;
use App\Http\Requests\EmailLogRequest;
use App\Http\Requests\UpdateEmailLogStatusRequest;
use App\Mail\EmailMailable;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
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

        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $emailLog->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }
        
        $user = auth()->user();

        if (!empty($user->email)) {
            $user = Employee::where('work_email', $user->email)->first();
        } else if (!empty($user->work_email)) {
            $user = Employee::where('work_email', $user->work_email)->first();
        }else{
            $user = Employee::first();
        }

        $agentEmail = $user?->work_email;

        $adminEmail = config('mail.from.address');
        $replyToEmail = $agentEmail ?: $adminEmail;
       // $replyToEmail='nirmalgoswami247@gmail.com';
        
        Mail::to($emailLog->to_email)
            ->cc($emailLog->cc ?? [])
            ->bcc($emailLog->bcc ?? [])
            ->send(new EmailMailable(
                $emailLog, $replyToEmail
            ));

        self::disableAuditing();    
        $emailLog->update([
            'sent_at' => now(),
            'status' => self::STATUS_SENT
        ]);
        self::enableAuditing();

        $contact = Contact::find($request->contact_id);
        $contact->disableAuditing();
        $contact->updateContactUpdatedAt();
        $contact->enableAuditing();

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
