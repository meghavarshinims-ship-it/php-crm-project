<?php

namespace App\Models\Tenant;

use App\Http\Requests\HomeDesignStoryRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class HomeDesignStory extends Model implements AuditableContract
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

    public static function createFromRequest(HomeDesignStoryRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(HomeDesignStoryRequest $request)
    {
        return $this->update($request->validated());
    }
}
