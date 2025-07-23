<?php

namespace App\Models\Tenant;

use App\Http\Requests\RegionRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;

class Region extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_region', "region_id", "contact_id");
    }

    public static function createFromRequest(RegionRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(RegionRequest $request)
    {
        return $this->update($request->validated());
    }
}
