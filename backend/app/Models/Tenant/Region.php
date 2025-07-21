<?php

namespace App\Models\Tenant;

use App\Http\Requests\RegionRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Region extends Model
{
    use SoftDeletes, AuditableFieldsTrait;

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
