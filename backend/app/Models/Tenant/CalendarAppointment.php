<?php

namespace App\Models\Tenant;

use App\Builders\CalendarAppointmentBuilder;
use App\Http\Requests\CalendarRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use Illuminate\Support\Str;
use App\Models\Timezone;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Contact;

use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class CalendarAppointment extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $fillable = [
        'calendar_id',
        'first_name',
        'last_name',
        'email',
        'phone',
        'appointment_title',
        'team_member',
        'contact_id',
        'status',
        'start_time',
        'end_time',
        'additional_info',
        'record_status',
        'meeting_location',
        'meeting_url',
        'appointment_source',
        'opportunity_id',
        'reminder_enabled',
        'reminder_before_minutes',
        'user_timezone',
        'reminder_type',
        'person_address',
        'reminder_sent',
        'reminder_sent_at',

    ];

    // protected $casts = [
    //     'start_time' => 'datetime',
    //     'end_time'   => 'datetime',
    // ];

    public function calendar()
    {
        return $this->belongsTo(Calendar::class);
    }

    public function teamMember()
    {
        return $this->belongsTo(Employee::class, 'team_member'); 
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class, 'contact_id');
    }
    public function opportunity()
    {
        return $this->belongsTo(Opportunity::class, 'opportunity_id');
    }

    public function newEloquentBuilder($query)
    {
        return new CalendarAppointmentBuilder($query);
    }
    

}