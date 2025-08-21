<?php

namespace App\Models\Tenant;

use App\Builders\IndustryBuilder;
use App\Http\Requests\IndustryRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Industry extends Model implements AuditableContract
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

    public function newEloquentBuilder($builder)
    {
        return new IndustryBuilder($builder);
    }

    public static function createFromRequest(IndustryRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(IndustryRequest $request)
    {
        return $this->update($request->validated());
    }
}