<?php

namespace App\Models\Tenant;

use App\Builders\LeadSourceBuilder;
use App\Http\Requests\LeadSourceRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class LeadSource extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        'id',
    ];

    protected $casts = [
        'status' => 'string',
    ];

    /**
     * Use custom builder
     */
    public function newEloquentBuilder($query)
    {
        return new LeadSourceBuilder($query);
    }

    /**
     * Route model binding (tenant-aware)
     */
    public function resolveRouteBinding($value, $field = null)
    {
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    /**
     * Factory method for creating from request
     */
    public static function createFromRequest(LeadSourceRequest $request)
    {
        return self::create($request->validated());
    }

    /**
     * Factory method for updating from request
     */
    public function updateFromRequest(LeadSourceRequest $request)
    {
        return $this->update($request->validated());
    }
}
