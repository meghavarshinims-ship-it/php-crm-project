<?php

namespace App\Models\Tenant;

use App\Builders\AppointmentBuilder;
use App\Http\Requests\AppointmentRequest;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;

class Appointment extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $casts = [
        'date' => 'date',
        "time" => "datetime:H:i"
    ];

    public const LOCATION_ONLINE = "ONLINE";
    public const LOCATION_OFFLINE = "OFFLINE";

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function newEloquentBuilder($builder)
    {
        return new AppointmentBuilder($builder);
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function agent()
    {
        return $this->belongsTo(Employee::class, "agent_id");
    }

    public static function createFromRequest(AppointmentRequest $request)
    {
        return self::create($request->getAppointmentPayload());
    }

    public function updateFromRequest(AppointmentRequest $request)
    {
        return $this->update($request->getAppointmentPayload());
    }
}
