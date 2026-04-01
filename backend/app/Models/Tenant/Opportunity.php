<?php

namespace App\Models\Tenant;

use App\Builders\OpportunityBuilder;
use App\Http\Requests\OpportunityRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;

class Opportunity extends Model implements HasMedia, AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable, InteractsWithMedia;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $casts = [
        'date' => 'date',
        'time' => 'datetime:H:i',
        'won_at' => 'datetime',
        'lost_at' => 'datetime',
        'last_status_changed_at' => 'datetime',
        'last_stage_changed_at' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'expected_closing_date' => 'date',
        'estimated_move_in' => 'date',
        'custom_fields' => 'array',
    ];

    public static function booted()
    {
        static::created(function ($opportunity) {
            $opportunity->last_status_changed_at = now();

            if ($opportunity?->opportunityStatus?->status === 'Won') {
                $opportunity->won_at = now();
                $opportunity->lost_at = null;
            }

            if ($opportunity?->opportunityStatus?->status === 'Lost') {
                $opportunity->lost_at = now();
                $opportunity->won_at = null;
            }

            // Trigger History entry for creation
            (new \App\Services\Tenant\OpportunityStageService())->recordStageMovement($opportunity);
        });

        static::updated(function ($opportunity) {
            if ($opportunity->wasChanged('opportunity_stage_id')) {
                (new \App\Services\Tenant\OpportunityStageService())->recordStageMovement($opportunity);
            }
        });

        static::updating(function ($opportunity) {
            if ($opportunity->isDirty('opportunity_status_id')) {
                $opportunity->last_status_changed_at = now();

                if ($opportunity->opportunityStatus->status === 'Won') {
                    $opportunity->won_at = now();
                    $opportunity->lost_at = null;
                }

                if ($opportunity->opportunityStatus->status === 'Lost') {
                    $opportunity->lost_at = now();
                    $opportunity->won_at = null;
                }
            }

            if ($opportunity->isDirty('opportunity_stage_id')) {
                $opportunity->last_stage_changed_at = now();

                if ($opportunity->opportunityStage) {
                    if ($opportunity->opportunityStage->name === 'Won') {
                        $opportunity->won_at = now();
                    }

                    if ($opportunity->opportunityStage->name === 'Lost') {
                        $opportunity->lost_at = now();
                    }
                }
            }
        });
    }

    public function newEloquentBuilder($builder)
    {
        return new OpportunityBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('attachments');
    }

    public function getAttachmentsAttribute()
    {
        $data = $this->getMedia('attachments');

        $attachments = [];

        foreach ($data as $key => $document) {
            $attachments[$key]['id'] = $document->id;
            $attachments[$key]['type'] = $document->mime_type;
            $attachments[$key]['file_name'] = $document->file_name;
            $attachments[$key]['name'] = $document->name;
            $attachments[$key]['order_column'] = $document->order_column;
            $attachments[$key]['url'] = $document->getUrl();
        }

        return array_values(Arr::sort($attachments, function ($value) {
            return $value['order_column'];
        }));
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'opportunity_tag', "opportunity_id", "tag_id");
    }

    public function followers()
    {
        return $this->belongsToMany(Employee::class, 'opportunity_follower', "opportunity_id", "follower_id");
    }

    public function opportunityStage()
    {
        return $this->belongsTo(OpportunityStage::class);
    }

    public function opportunityStatus()
    {
        return $this->belongsTo(OpportunityStatus::class);
    }

    public function owner()
    {
        return $this->belongsTo(Employee::class, "owner_id");
    }

    public function opportunityCreated()
    {
        return $this->belongsTo(Employee::class, "created_by");
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    // New relationships
    public function pipline()
    {
        return $this->belongsTo(Pipline::class);
    }

    public function industryType()
    {
        return $this->belongsTo(IndustryType::class);
    }

    public function industry()
    {
        return $this->belongsTo(Industry::class);
    }

    public function interested()
    {
        return $this->belongsTo(Interested::class);
    }

    public function followUp()
    {
        return $this->belongsTo(FollowUp::class, "follow_up_id");
    }

    public function additionalContacts()
    {
        return $this->belongsToMany(
            Contact::class,
            'opportunity_additional_contacts',
            'opportunity_id',
            'additional_contact_id'
        )->whereNull('contacts.deleted_at');
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function single_contact()
    {
        return $this->belongsTo(Contact::class, foreignKey: "contact_id");
    }
    public function selected_opportunityStatus()
    {
        return $this->belongsTo(OpportunityStatus::class, foreignKey: "opportunity_status_id");
    }
    public static function createFromRequest(OpportunityRequest $request)
    {
        $opportunity = self::create($request->getOpportunityPayload());

        $opportunity->tags()->sync($request->tags);

        $opportunity->followers()->sync($request->followers);

        if ($request->filled('additional_contact_ids')) {
            $opportunity->additionalContacts()->sync(
                array_unique($request->additional_contact_ids)
            );
        }

        return $opportunity->load('additionalContacts');
    }

    public function updateFromRequest(OpportunityRequest $request)
    {
        $payload = $request->getOpportunityPayload();
        $allOld = [];
        $allNew = [];

        self::disableAuditing();

        // 1. Capture Native Changes
        $oldData = $this->getRawOriginal();
        $this->update($payload);

        $systemFields = [
            'updated_at', 'updated_by', 'updated_ip',
            'created_at', 'created_by', 'created_ip',
            'deleted_at', 'deleted_by', 'deleted_ip',
            'last_stage_changed_at', 'last_status_changed_at',
            'won_at', 'lost_at', 'record_status', 'order'
        ];

        // Normalize a value: treat null, '', 0, false as equivalent (falsy)
        $normalize = function ($v) {
            if (is_null($v) || $v === '' || $v === false || $v === 0 || $v === '0' || $v === 'false') {
                return '';
            }
            return (string) $v;
        };

        foreach ($this->getChanges() as $field => $newVal) {
            if (in_array($field, $systemFields)) continue;
            $oldVal = $oldData[$field] ?? null;

            if ($normalize($oldVal) === $normalize($newVal)) continue;

            $allOld[$field] = $oldVal;
            $allNew[$field] = $newVal;

            if ($field === 'phone_no') {
                $allOld['country_code'] = $oldData['country_code'] ?? null;
                $allNew['country_code'] = $this->country_code;
            }
        }

        // 2. Capture Additional Contacts
        if ($request->has('additional_contact_ids')) {
            $oldIds = $this->additionalContacts()->pluck('contacts.id')->toArray();
            $newIds = $request->additional_contact_ids ?? [];
            $this->additionalContacts()->sync($newIds);

            sort($oldIds);
            sort($newIds);
            if ($oldIds != $newIds) {
                $allOld['additional_contacts'] = $oldIds;
                $allNew['additional_contacts'] = $newIds;
            }
        }

        // 3. Capture Tags
        if ($request->has('tags')) {
            $oldTags = $this->tags()->pluck('tag_id')->toArray();
            $newTags = $request->tags ?? [];
            $this->tags()->sync($newTags);

            sort($oldTags);
            sort($newTags);
            if ($oldTags != $newTags) {
                $allOld['tags'] = $oldTags;
                $allNew['tags'] = $newTags;
            }
        }

        // 4. Capture Followers
        if ($request->has('followers')) {
            $oldFollowers = $this->followers()->pluck('follower_id')->toArray();
            $newFollowers = $request->followers ?? [];
            $this->followers()->sync($newFollowers);

            sort($oldFollowers);
            sort($newFollowers);
            if ($oldFollowers != $newFollowers) {
                $allOld['followers'] = $oldFollowers;
                $allNew['followers'] = $newFollowers;
            }
        }

        // 5. Attachments
        if ($request->hasFile('attachments')) {
            foreach ($request->attachments as $attachment) {
                $this->addMedia($attachment)->toMediaCollection('attachments');
            }
        }

        if ($request->filled('attachments_to_delete') && is_array($request->attachments_to_delete)) {
            foreach ($request->attachments_to_delete as $mediaId) {
                $media = $this->getMedia('attachments')->where('id', $mediaId)->first();
                if ($media) $media->delete();
            }
        }

        self::enableAuditing();

        // 6. Fire a Single Consolidated Audit
        if (!empty($allNew)) {
            $user = request()->user();
            \OwenIt\Auditing\Models\Audit::create([
                'user_id' => $user?->id,
                'user_type' => $user ? get_class($user) : null,
                'auditable_id' => $this->id,
                'auditable_type' => get_class($this),
                'event' => 'updated',
                'old_values' => $allOld,
                'new_values' => $allNew,
                'url' => request()->fullUrl(),
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
                'contact_id' => $this->contact_id
            ]);
        }

        return $this;
    }

    public function source_details()
    {
        return $this->belongsTo(LeadSource::class, 'source_id');
    }

    public function opportunity_stage()
    {
        return $this->belongsTo(OpportunityStage::class, 'opportunity_stage_id');
    }
}
