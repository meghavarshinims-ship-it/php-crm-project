<?php

namespace App\Models\Tenant;

use App\Http\Requests\CommunityTypeRequest;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CommunityType extends Model
{
    use SoftDeletes;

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

    public static function createFromRequest(CommunityTypeRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(CommunityTypeRequest $request)
    {
        return $this->update($request->validated());
    }
}