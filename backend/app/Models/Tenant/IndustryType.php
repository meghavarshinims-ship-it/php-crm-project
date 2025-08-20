<?php

namespace App\Models\Tenant;

use App\Builders\IndustryTypeBuilder;
use App\Http\Requests\IndustryTypeRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class IndustryType extends Model implements AuditableContract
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
        return new IndustryTypeBuilder($builder);
    }

    public static function createFromRequest(IndustryTypeRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(IndustryTypeRequest $request)
    {
        return $this->update($request->validated());
    }
}