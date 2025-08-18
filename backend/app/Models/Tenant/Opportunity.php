<?php

namespace App\Models\Tenant;

use App\Builders\OpportunityBuilder;
use App\Http\Requests\OpportunityRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Opportunity extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $casts = [
        'date' => 'date',
        "time" => "datetime:H:i"
    ];

    public static function booted()
    {
        static::updating(function ($opportunity) {
            if ($opportunity->isDirty('opportunity_status_id')) {
                $opportunity->last_status_changed_at = now();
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

    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'opportunity_tag', "opportunity_id", "tag_id");
    }

    public function opportunityStage()
    {
        return $this->belongsTo(opportunityStage::class);
    }

    public function opportunityStatus()
    {
        return $this->belongsTo(OpportunityStatus::class);
    }

    public function owner()
    {
        return $this->belongsTo(Employee::class, "owner_id");
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function follower()
    {
        return $this->belongsTo(Employee::class, "follower_id");
    }

    public static function createFromRequest(OpportunityRequest $request)
    {
        $opportunity = self::create($request->getOpportunityPayload());

        $opportunity->tags()->sync($request->tags);

        return $opportunity;
    }

    public function updateFromRequest(OpportunityRequest $request)
    {
        $this->update($request->getOpportunityPayload());

        $this->tags()->sync($request->tags);

        if ($this->opportunityStage->is_contact_stage && !$this->is_opportunity_converted) {
            $contact = Contact::create([
                "first_name" => $this->contact_name,
                "last_name" => $this->opportunity_name,
                "email" => $this->email,
                "phone_no" => $this->phone_no,
                "agent_id" => $this->owner_id ?? $request->user()->id,
            ]);

            $contact->tags()->sync($this->tags->pluck('id')->toArray());

            $this->update([
                "is_opportunity_converted" => true
            ]);
        }

        return $this;
    }
}
