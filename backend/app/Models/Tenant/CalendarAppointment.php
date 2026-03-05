<?php

namespace App\Models\Tenant;

use App\Builders\CalendarAppointmentBuilder;
use App\Http\Requests\CalendarRequest;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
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
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait;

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
        'guest_list',
        'appointment_color',
        'task_id',
        'google_event_id',
        'zoom_meeting_id',
        'outlook_meeting_id',

    ];
    

    protected $casts = [
        'guest_list' => 'array',
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'reminder_sent_at' => 'datetime',
    ];

    protected $auditExclude = [
        'id',
        'task_id',
        'record_status',
        'deleted_at',
        'updated_by',
        'updated_at',
        'deleted_by',
        'updated_ip',
        'deleted_ip',
        'created_ip',
        'created_by',
        'created_at',
        'meeting_url',
        'google_event_id',
        'zoom_meeting_id',
        'outlook_meeting_id'

    ];
    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'appointment_contacts', 'appointment_id', 'contact_id');
    }
    public function contact()
    {
        return $this->belongsTo(Contact::class, 'contact_id');
    }

    public function getContactGuestsAttribute()
    {
        if (!$this->guest_list) {
            return [];
        }

        return collect($this->guest_list)
            ->whereNotNull('contact_id')
            ->pluck('contact_id')
            ->values()
            ->toArray();
    }

    public function getNonContactGuestEmailsAttribute()
    {
        if (!$this->guest_list || !is_array($this->guest_list)) {
            return [];
        }

        return collect($this->guest_list)
            ->where('contact_id', null)
            ->pluck('email')
            ->values()
            ->toArray();
    }

    public function calendar()
    {
        return $this->belongsTo(Calendar::class);
    }

    public function teamMember()
    {
        return $this->belongsTo(Employee::class, 'team_member'); 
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