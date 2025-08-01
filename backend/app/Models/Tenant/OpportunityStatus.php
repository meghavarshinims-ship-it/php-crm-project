<?php

namespace App\Models\Tenant;

use App\Builders\OpportunityStatusBuilder;
use App\Http\Requests\OpportunityStatusRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class OpportunityStatus extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new OpportunityStatusBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public static function createFromRequest(OpportunityStatusRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(OpportunityStatusRequest $request)
    {
        return $this->update($request->validated());
    }
}
