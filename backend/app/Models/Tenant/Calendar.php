<?php

namespace App\Models\Tenant;

use App\Builders\CalendarBuilder;
use App\Http\Requests\CalendarRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use Illuminate\Support\Str;
use App\Models\Timezone;
use App\Models\Tenant\Employee;
use App\Models\Tenant\CalendarAppointment;

use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Calendar extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $casts = [
        'weekly_availability' => 'array',
    ];

    public static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->unique_id)) {
                $model->unique_id = Str::upper(Str::random(20));
            }
        });
    }

    public function newEloquentBuilder($builder)
    {
        return new CalendarBuilder($builder);
    }

     public function getLogoAttribute()
    {
        $logo = $this->attributes['logo'] ?? null;

        return $logo ? url("storage/{$logo}") : null;
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }
    public function teamMember()
    {
        return $this->belongsTo(Employee::class, 'team_member_id');
    }

    public function appointments()
    {
        return $this->hasMany(CalendarAppointment::class, 'calendar_id');
    }


    public static function createFromRequest(CalendarRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(CalendarRequest $request)
    {
        return $this->update($request->validated());
    }
    public function timezone()
    {
        return $this->belongsTo(Timezone::class, 'timezone_id');
    }
}