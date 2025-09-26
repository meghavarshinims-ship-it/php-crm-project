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
use Illuminate\Http\UploadedFile;
use App\Models\Company;
use App\Models\Tenant\Employee;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

class CalendarAppointmentController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $limit = $request->limit ?? config('crm.limit', 10);

            $appointments = CalendarAppointment::with(['calendar', 'teamMember', 'contact'])
                ->applyFilters($request->all())
                ->latest()
                ->paginate($limit);

            return apiResponse(
                200,
                "Calendar appointments retrieved successfully",
                CalendarAppointmentResource::collection($appointments)
            );

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve appointments: " . $e->getMessage());
        }
    }

    /**
     * Book an appointment.
     */
    public function store(CalendarAppointmentRequest $request)
    {
        try {
            $validated   = $request->validated();

            $calendarId   = $validated['calendar_id'];
            $calendar     = Calendar::with('timezone')->findOrFail($calendarId);
            $teamMemberId = $validated['team_member'] ?? $calendar->team_member_id;

            // Step 1: Detect user timezone (frontend should ideally send it, fallback from IP if needed)
            $userTimezone = $validated['user_timezone'] ?? $request->header('X-Timezone') ?? 'UTC';

            // Step 2: Calendar timezone
            $calendarTimezone = $calendar->timezone->name ?? config('app.timezone');

            // Step 3: Convert from user timezone → calendar timezone → store as UTC
            $startTime = Carbon::parse($validated['start_time'], $userTimezone)
                ->setTimezone($calendarTimezone);

            $endTime = Carbon::parse($validated['end_time'], $userTimezone)
                ->setTimezone($calendarTimezone);

            $contactId = $validated['contact_id'] ?? null;

            $profileController = new BusinessProfileController();
            $profileResponse   = $profileController->getBusinessProfile($request);
            $profile = $profileResponse->getData(true);
            $company = $profile['data']['company'];

            // Create or fetch contact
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
                        'office_no'     => $company->id ?? null,
                    ];

                    $contact = Contact::create($contactData);
                    $contactId = $contact->id;
                }
            }

            // Fill contact details if available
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

            // Prevent overlapping in calendar timezone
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

            $employee = Employee::find($teamMemberId);

            // Save appointment
            $appointment = CalendarAppointment::create([
                'calendar_id'       => $calendar->id,
                'first_name'        => $first_name,
                'last_name'         => $last_name,
                'email'             => $email,
                'phone'             => $phone_no,
                'appointment_title' => $validated['appointment_title'] ?? null,
                'team_member'       => $teamMemberId,
                'contact_id'        => $contactId,
                'status'            => $validated['status'] ?? 'confirmed',
                'start_time'        => $startTime,
                'end_time'          => $endTime,
                'additional_info'   => $validated['additional_info'] ?? null,
            ]);

            try {
                Mail::to($email)
                    ->send(new CalendarAppointmentScheduleMail($company, $employee, $appointment));
            } catch (\Exception $mailException) {
                return apiResponse(500, "Appointment booked but failed to send email: " . $mailException->getMessage(), new CalendarAppointmentResource($appointment));
            }

            return apiResponse(201, "Appointment booked successfully", new CalendarAppointmentResource($appointment));

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to book appointment: " . $e->getMessage());
        }
    }

    /**
     * Show a single appointment.
     */
    public function show(CalendarAppointment $appointment)
    {
        try {
            return apiResponse(200, "Appointment retrieved successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve appointment: " . $e->getMessage());
        }
    }

    /**
     * Check available slots for a given calendar & date.
     */
    public function availability(Request $request, $calendarId)
    {
        try {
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

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve availability: " . $e->getMessage());
        }
    }

    /**
     * Cancel an appointment
     */
    public function cancel(Request $request, $id)
    {
        try {
            $appointment = CalendarAppointment::findOrFail($id);

            $appointment->status = 'cancelled';
            $appointment->save();

            return apiResponse(200, "Appointment cancelled successfully", new CalendarAppointmentResource($appointment));

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to cancel appointment: " . $e->getMessage());
        }
    }

    /**
     * Reschedule an appointment
     */
    public function reschedule(Request $request, $id)
    {
        try {
            $appointment = CalendarAppointment::findOrFail($id);

            $request->validate([
                'start_time' => 'required|date',
                'end_time'   => 'required|date|after:start_time',
            ]);

            $startTime = Carbon::parse($request->start_time);
            $endTime   = Carbon::parse($request->end_time);

            $exists = CalendarAppointment::where('calendar_id', $appointment->calendar_id)
                ->where('id', '!=', $appointment->id)
                ->where('record_status', 1)
                ->where(function ($q) use ($startTime, $endTime) {
                    $q->where('start_time', '<', $endTime)
                      ->where('end_time', '>', $startTime);
                })
                ->exists();

            if ($exists) {
                return apiResponse(409, "Selected slot is already booked");
            }

            $appointment->start_time = $startTime;
            $appointment->end_time   = $endTime;
            $appointment->status     = 'rescheduled';
            $appointment->save();

            return apiResponse(200, "Appointment rescheduled successfully", new CalendarAppointmentResource($appointment));

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to reschedule appointment: " . $e->getMessage());
        }
    }

    /**
     * Convert duration like "HH:MM:SS" or numeric to minutes.
     */
    private function timeToMinutes($duration)
    {
        try {
            if (is_numeric($duration)) return (int)$duration;

            if (preg_match('/^(\d{2}):(\d{2}):(\d{2})$/', $duration, $matches)) {
                $hours   = (int)$matches[1];
                $minutes = (int)$matches[2];
                return $hours * 60 + $minutes;
            }

            return 30;
        } catch (\Exception $e) {
            return 30; // fallback default
        }
    }
}
