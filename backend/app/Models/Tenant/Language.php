<?php

namespace App\Models\Tenant;

use App\Builders\LanguageBuilder;
use App\Http\Requests\LanguageRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Language extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new LanguageBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public static function createFromRequest(LanguageRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(LanguageRequest $request)
    {
        return $this->update($request->validated());
    }
}