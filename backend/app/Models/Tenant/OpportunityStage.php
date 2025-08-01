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

    public static function createFromRequest(OpportunityStageRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(OpportunityStageRequest $request)
    {
        return $this->update($request->validated());
    }
}
