<?php

namespace App\Models\Tenant;

use App\Http\Requests\HomeDesignSeriesRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class HomeDesignSeries extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        $this->setConnection('tenant');
        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public static function createFromRequest(HomeDesignSeriesRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(HomeDesignSeriesRequest $request)
    {
        return $this->update($request->validated());
    }
}
