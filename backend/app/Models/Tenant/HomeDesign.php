<?php

namespace App\Models\Tenant;

use App\Http\Requests\HomeDesignRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;

class HomeDesign extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_home_design', "home_design_id", "contact_id");
    }

    public function communities()
    {
        return $this->belongsToMany(Community::class, 'community_home_design', "home_design_id", "community_id");
    }

    public static function createFromRequest(HomeDesignRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(HomeDesignRequest $request)
    {
        return $this->update($request->validated());
    }
}
