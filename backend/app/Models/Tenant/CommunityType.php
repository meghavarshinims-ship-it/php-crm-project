<?php

namespace App\Models\Tenant;

use App\Http\Requests\CommunityTypeRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class CommunityType extends Model implements AuditableContract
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

    public function communities()
    {
        return $this->belongsToMany(Community::class, 'community_community_type', "community_type_id", "community_id");
    }

    public static function createFromRequest(CommunityTypeRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(CommunityTypeRequest $request)
    {
        return $this->update($request->validated());
    }
}