<?php

namespace App\Models\Tenant;

use App\Http\Requests\HomeDesignStatusRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class HomeDesignStatus extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    // Add this line to specify the table name
    protected $table = 'home_design_status';

    protected $guarded = ["id"];

    public function resolveRouteBinding($value, $field = null)
    {
        $this->setConnection('tenant');
        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public static function createFromRequest(HomeDesignStatusRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(HomeDesignStatusRequest $request)
    {
        return $this->update($request->validated());
    }
}
