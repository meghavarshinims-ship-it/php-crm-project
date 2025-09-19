<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarAppointmentRequest;
use App\Http\Resources\CalendarAppointmentResource;
use App\Models\Tenant\CalendarAppointment;
use App\Models\Tenant\Calendar;
use App\Models\Tenant\Contact;
use App\Mail\CalendarAppointmentScheduleMail;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Carbon\CarbonInterval;
use Illuminate\Http\UploadedFile;
use App\Models\Company;
use App\Models\Tenant\Employee;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Auth;

class CalendarAppointmentController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->limit ?? config('crm.limit', 10);

        $appointments =  CalendarAppointment::with(['calendar', 'teamMember', 'contact'])
            ->applyFilters($request->all())
            ->latest()
            ->paginate($limit);
        // return $appointments;
        return apiResponse(
            200,
            "Calendar appointments retrieved successfully",
            CalendarAppointmentResource::collection($appointments)
        );
    }

    /**
     * Book an appointment.
     */
    public function store(CalendarAppointmentRequest $request)
    {
        
        
        $validated   = $request->validated();

        $calendarId  = $validated['calendar_id'];
        $calendar    = Calendar::with('timezone')->findOrFail($calendarId);
        $teamMemberId = $validated['team_member'] ?? $calendar->team_member_id;

        // Normalize to UTC for storage
        $timezone  = $calendar->timezone->name ?? config('app.timezone');
        $startTime = Carbon::parse($validated['start_time'], $timezone)->utc();
        $endTime   = Carbon::parse($validated['end_time'], $timezone)->utc();

        $contactId = $validated['contact_id'] ?? null;

        // Create or fetch contact if email is given
        if (!empty($validated['email']) && is_null($contactId)) {
            $contactId = Contact::where('email', $validated['email'])->value('id');

            if (!$contactId) {
                $contactData = [
                    'first_name'    => $validated['first_name'] ?? null,
                    'last_name'     => $validated['last_name'] ?? null,
                    'email'         => $validated['email'],
                    'phone'         => $validated['phone'] ?? null,
                    'status'        => 'PROTECT',
                    'home_phone_no' => $validated['phone'] ?? null,
                    'office_no'     => 12,
                ];

                $contact = Contact::create($contactData);
                $contactId = $contact->id;
            }
        }

        // Fill contact details if we have a contact_id
        $first_name = $validated['first_name'] ?? null;
        $last_name  = $validated['last_name'] ?? null;
        $email      = $validated['email'] ?? null;
        $phone_no   = $validated['phone'] ?? null;

        if (!is_null($contactId)) {
            $contact = Contact::find($contactId);
            if ($contact) {
                $first_name = $first_name ?? $contact->first_name;
                $last_name  = $last_name ?? $contact->last_name;
                $email      = $email ?? $contact->email;
                $phone_no   = $phone_no ?? $contact->phone_no;
            }
        }

        // ✅ Prevent overlapping
        $exists = CalendarAppointment::where('calendar_id', $calendar->id)
            ->where('record_status', 1)
            ->where(function ($q) use ($startTime, $endTime) {
                $q->where('start_time', '<', $endTime)
                ->where('end_time', '>', $startTime);
            })
            ->exists();

        if ($exists) {
            return apiResponse(409, "Selected slot is already booked");
        }
        
        $company = Auth::user();
        $employee = Employee::find($teamMemberId);
     
        // ✅ Create appointment
        $appointment = CalendarAppointment::create([
            'calendar_id'       => $calendar->id,
            'first_name'        => $first_name,
            'last_name'         => $last_name,
            'email'             => $email,
            'phone'             => $phone_no,
            'appointment_title' => $validated['appointment_title'] ?? null,
            'team_member'       => $teamMemberId,
            'contact_id'        => $contactId,
            'status'            => $validated['status'] ?? 'pending',
            'start_time'        => $startTime,
            'end_time'          => $endTime,
            'additional_info'   => $validated['additional_info'] ?? null,
        ]);

        // Send the appointment mail
        Mail::to($email)
            ->send(new CalendarAppointmentScheduleMail($company, $employee, $appointment));

        return apiResponse(201, "Appointment booked successfully", new CalendarAppointmentResource($appointment));
    }

    /**
     * Show a single appointment.
     */
    public function show(CalendarAppointment $appointment)
    {
        return apiResponse(200, "Appointment retrieved successfully", new CalendarAppointmentResource($appointment));
    }

    /**
     * Check available slots for a given calendar & date.
     */
    public function availability(Request $request, $calendarId)
    {
        $request->validate(['date' => 'required|date']);

        $calendar = Calendar::with('timezone')->findOrFail($calendarId);
        $timezone = $calendar->timezone->name ?? config('app.timezone');
        $date = $request->date;

        $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);

        // Use weekly availability from calendar, fallback to default hours
        $weeklyAvailability = $calendar->weekly_availability ?? [
            'Mon' => [['start_time' => '09:00', 'end_time' => '17:00']],
            'Tue' => [['start_time' => '09:00', 'end_time' => '17:00']],
            'Wed' => [['start_time' => '09:00', 'end_time' => '17:00']],
            'Thu' => [['start_time' => '09:00', 'end_time' => '17:00']],
            'Fri' => [['start_time' => '09:00', 'end_time' => '17:00']],
        ];

        $dayName = Carbon::parse($date)->format('D');
        $workingHours = $weeklyAvailability[$dayName] ?? [['start_time' => '09:00', 'end_time' => '17:00']];

        $slots = [];

        foreach ($workingHours as $range) {
            $start = Carbon::parse("{$date} {$range['start_time']}", $timezone);
            $end   = Carbon::parse("{$date} {$range['end_time']}", $timezone);

            while ($start->copy()->addMinutes($meetingDuration) <= $end) {
                $slotEnd = $start->copy()->addMinutes($meetingDuration);

                // Check if slot overlaps with existing appointments
                $isBooked = CalendarAppointment::where('calendar_id', $calendar->id)
                    ->where('record_status', 1)
                    ->where(function($q) use ($start, $slotEnd) {
                        $q->where(function ($q2) use ($start, $slotEnd) {
                            $q2->whereBetween('start_time', [$start, $slotEnd])
                               ->orWhereBetween('end_time', [$start, $slotEnd]);
                        })
                        ->orWhere(function($q3) use ($start, $slotEnd) {
                            $q3->where('start_time', '<', $start)
                               ->where('end_time', '>', $slotEnd);
                        });
                    })->exists();

                if (!$isBooked) {
                    $slots[] = [
                        'start_time' => $start->format('Y-m-d H:i'),
                        'end_time'   => $slotEnd->format('Y-m-d H:i'),
                    ];
                }

                // Move to next slot (slot interval)
                $slotInterval = $this->timeToMinutes($calendar->slot_interval ?? '00:15:00');
                $start->addMinutes($slotInterval);
            }
        }

        return apiResponse(200, "Available slots retrieved", $slots);
    }


    /**
     * Cancel an appointment
     */
    public function cancel(Request $request, $id)
    {
        $appointment = CalendarAppointment::findOrFail($id);

        // Update status
        $appointment->status = 'cancelled';
        $appointment->save();

        return apiResponse(
            200,
            "Appointment cancelled successfully",
            new CalendarAppointmentResource($appointment)
        );
    }

    /**
     * Reschedule an appointment
     */
    public function reschedule(Request $request, $id)
    {
        $appointment = CalendarAppointment::findOrFail($id);

        $request->validate([
            'start_time' => 'required|date',
            'end_time'   => 'required|date|after:start_time',
        ]);

        $startTime = Carbon::parse($request->start_time);
        $endTime   = Carbon::parse($request->end_time);

        // Check for overlapping appointments in the same calendar
        $exists = CalendarAppointment::where('calendar_id', $appointment->calendar_id)
            ->where('id', '!=', $appointment->id) // exclude current appointment
            ->where('record_status', 1)
            ->where(function ($q) use ($startTime, $endTime) {
                $q->where('start_time', '<', $endTime)
                  ->where('end_time', '>', $startTime);
            })
            ->exists();

        if ($exists) {
            return apiResponse(409, "Selected slot is already booked");
        }

        // Update appointment times
        $appointment->start_time = $startTime;
        $appointment->end_time   = $endTime;
        $appointment->status  = 'rescheduled';
        $appointment->save();

        return apiResponse(
            200,
            "Appointment rescheduled successfully",
            new CalendarAppointmentResource($appointment)
        );
    }

    /**
     * Convert duration like "HH:MM:SS" or numeric to minutes.
     */
    private function timeToMinutes($duration)
    {
        if (is_numeric($duration)) return (int)$duration;

        if (preg_match('/^(\d{2}):(\d{2}):(\d{2})$/', $duration, $matches)) {
            $hours   = (int)$matches[1];
            $minutes = (int)$matches[2];
            return $hours * 60 + $minutes;
        }

        return 30;
    }
   
}
