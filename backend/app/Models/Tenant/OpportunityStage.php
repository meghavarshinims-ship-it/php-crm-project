<?php

namespace App\Models\Tenant;

use App\Builders\OpportunityStageBuilder;
use App\Http\Requests\OpportunityStageRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class OpportunityStage extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new OpportunityStageBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function pipline()
    {
        return $this->belongsTo(Pipline::class, "pipline_id");
    }

    public function opportunities()
    {
        $user = auth()->user();
        $roleSlug = $user?->role?->slug;
        return $this->hasMany(Opportunity::class, 'opportunity_stage_id')
        ->when($roleSlug === 'general_user' && $user, function ($query) use ($user) {
            $query->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                  ->orWhereHas('followers', function ($followerQuery) use ($user) {
                      $followerQuery->where('follower_id', $user->id);
                  });
            });
        });
       // return $this->hasMany(Opportunity::class, 'opportunity_stage_id');
    }

    public static function createFromRequest(OpportunityStageRequest $request)
    {
        $data = $request->validated();

        if (!empty($data['is_contact_stage']) && $data['is_contact_stage']) {
            self::where('is_contact_stage', true)->update(['is_contact_stage' => false]);
        }

        return self::create($data);
    }

    public function updateFromRequest(OpportunityStageRequest $request)
    {
        $data = $request->validated();

        if (!empty($data['is_contact_stage']) && $data['is_contact_stage']) {
            self::where('id', '!=', $this->id)
                ->where('is_contact_stage', true)
                ->update(['is_contact_stage' => false]);
        }

        return $this->update($data);
    }
}
