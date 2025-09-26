<?php

namespace App\Models\Tenant;

use App\Builders\NoteBuilder;
use App\Http\Requests\NoteRequest;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;

class Note extends Model implements AuditableContract, HasMedia
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait, InteractsWithMedia;

    protected $connection = 'tenant';

    protected $guarded = [
        'id',
    ];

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

    public function newEloquentBuilder($builder)
    {
        return new NoteBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function opportunity()
    {
        return $this->belongsTo(Opportunity::class);
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function agent()
    {
        return $this->belongsTo(Employee::class, "agent_id");
    }

    public static function createFromRequest(NoteRequest $request)
    {
        if ($request->contact_id) {
            $contact = Contact::find($request->contact_id);
            $contact->updateContactUpdatedAt();
        }

        $note = self::create($request->getNotePayload());

        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $note->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }

        return $note;
    }

    public function updateFromRequest(NoteRequest $request)
    {
        if ($request->contact_id && $this->contact_id && $this->contact_id !== $request->contact_id) {
            $contact = Contact::find($request->contact_id);
            $contact->updateContactUpdatedAt();
        }

        return $this->update($request->getNotePayload());
    }
}
