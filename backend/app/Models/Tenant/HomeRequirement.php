<?php

namespace App\Models\Tenant;

use App\Builders\HomeRequirementBuilder;
use App\Builders\TagBuilder;
use App\Http\Requests\HomeRequirementRequest;
use App\Http\Requests\TagRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;

class HomeRequirement extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = ['id'];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    protected static function booted()
    {
        static::deleting(function ($homeRequirement) {
            if ($homeRequirement->isForceDeleting()) {
                $homeRequirement->contacts()->detach();
            } else {
                $homeRequirement->contacts()->updateExistingPivot(
                    $homeRequirement->contacts->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                
            }
        });
    }

    public function newEloquentBuilder($builder)
    {
        return new HomeRequirementBuilder($builder);
    }

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_home_requirement', "home_requirement_id", "contact_id");
    }

    public static function createFromRequest(HomeRequirementRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(HomeRequirementRequest $request)
    {
        return $this->update($request->validated());
    }
}
