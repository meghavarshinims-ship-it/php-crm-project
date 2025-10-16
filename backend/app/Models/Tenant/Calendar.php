<?php

namespace App\Models\Tenant;

use App\Builders\CalendarBuilder;
use App\Http\Requests\CalendarRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use Illuminate\Support\Str;
use Carbon\Carbon;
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

    public function meetingDurationMinutes(): int
    {
        if (empty($this->meeting_duration)) {
            return 0;
        }
        [$h, $m, $s] = explode(':', $this->meeting_duration);
        return ((int)$h) * 60 + ((int)$m);
    }

    /**
     * Return slot interval in minutes.
     * If slot_interval saved as "00:30:00" use that; otherwise fallback to meeting duration.
     */
    public function slotIntervalMinutes(): int
    {
        if (!empty($this->slot_interval)) {
            // allow "HH:MM:SS" or "30" (minutes) or "30 minutes"
            $val = $this->slot_interval;
            if (preg_match('/^\d{2}:\d{2}:\d{2}$/', $val)) {
                [$h, $m, $s] = explode(':', $val);
                return ((int)$h) * 60 + ((int)$m);
            }
            if (preg_match('/^(\d+)\s*minute/i', $val, $match)) {
                return (int)$match[1];
            }
            if (is_numeric($val)) {
                return (int)$val;
            }
        }

        return $this->meetingDurationMinutes();
    }

    /**
     * Get availability ranges for a weekday key (payload uses "Mon","Tue",...)
     * Returns array of ranges or [].
     */
    public function availabilityForDay(string $weekdayKey): array
    {
        $weekly = $this->weekly_availability ?? [];
        return $weekly[$weekdayKey] ?? [];
    }

    /**
     * Generate available slots for a specific date, returned in the user's timezone.
     *
     * @param string $date Y-m-d (e.g. 2025-10-17)
     * @param string $userTimezone e.g. "Asia/Kolkata"
     * @return array list of slots: ['start'=>'ISO8601 in user tz','end'=>'...','available'=>true/false]
     *
     * Notes / assumptions:
     * - $this->timezone->name is the calendar's timezone (must exist)
     * - appointments stored in DB have `start_time` and `end_time` as UTC or with timezone; we compare by converting to user's tz.
     */
    public function generateSlotsForDate(string $date, string $userTimezone): array
    {
        $calendarTz = $this->timezone->name ?? config('app.timezone');
        $duration = $this->meetingDurationMinutes();
        $interval = $this->slotIntervalMinutes();

        if ($duration <= 0 || $interval <= 0) {
            return [];
        }

        // Map PHP weekday keys to your payload keys - expecting "Mon","Tue",...
        $carbonDate = Carbon::createFromFormat('Y-m-d', $date, $calendarTz);
        $weekdayKey = $carbonDate->format('D'); // Mon,Tue,...

        $ranges = $this->availabilityForDay($weekdayKey);
        if (empty($ranges)) {
            return [];
        }

        // Load appointments for the date once (convert to user tz for comparison)
        // We assume appointments have start_time/end_time as datetimes in DB (stored UTC or with tz).
        $appointments = $this->appointments()
            ->whereDate('start_time', $date) // this filters using DB date (calendar local date might differ) — see note below
            ->get()
            ->map(function($a) use ($userTimezone) {
                $start = Carbon::parse($a->start_time)->setTimezone($userTimezone);
                $end   = Carbon::parse($a->end_time)->setTimezone($userTimezone);
                return ['start' => $start, 'end' => $end];
            });

        $slots = [];

        foreach ($ranges as $range) {
            // Build start and end on the requested date in calendar timezone
            $rangeStartInCalTz = Carbon::createFromFormat(
                'Y-m-d H:i',
                $date . ' ' . $range['start_time'],
                $calendarTz
            );
            $rangeEndInCalTz = Carbon::createFromFormat(
                'Y-m-d H:i',
                $date . ' ' . $range['end_time'],
                $calendarTz
            );

            // Convert these to user's timezone for displaying/generation
            $rangeStartInUserTz = $rangeStartInCalTz->copy()->setTimezone($userTimezone);
            $rangeEndInUserTz   = $rangeEndInCalTz->copy()->setTimezone($userTimezone);

            // Iterate by slot interval in minutes
            $cursor = $rangeStartInUserTz->copy();
            while ($cursor->copy()->addMinutes($duration) <= $rangeEndInUserTz) {
                $slotStart = $cursor->copy();
                $slotEnd = $cursor->copy()->addMinutes($duration);

                // Check overlap with appointments
                $overlap = false;
                foreach ($appointments as $appt) {
                    // overlap if appt.start < slotEnd && appt.end > slotStart
                    if ($appt['start']->lt($slotEnd) && $appt['end']->gt($slotStart)) {
                        $overlap = true;
                        break;
                    }
                }

                $slots[] = [
                    'start' => $slotStart->toIso8601String(),
                    'end'   => $slotEnd->toIso8601String(),
                    'available' => !$overlap,
                ];

                // advance cursor by interval (not duration) so slots can be e.g. every 30mins but duration 60mins
                $cursor->addMinutes($interval);
            }
        }

        return $slots;
    }
}