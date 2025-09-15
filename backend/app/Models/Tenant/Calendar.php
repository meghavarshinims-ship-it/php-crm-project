<?php

namespace App\Models\Tenant;

use App\Builders\CalendarBuilder;
use App\Http\Requests\CalendarRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Calendar extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $casts = [
        'days_available' => 'array',
    ];

    public function newEloquentBuilder($builder)
    {
        return new CalendarBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public static function createFromRequest(CalendarRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(CalendarRequest $request)
    {
        return $this->update($request->validated());
    }
}