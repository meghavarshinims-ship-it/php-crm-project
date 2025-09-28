<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarRequest;
use App\Http\Resources\CalendarResource;
use App\Models\Tenant\Calendar;
use App\Models\Timezone;
use App\Models\Tenant\CalendarAppointment;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Carbon\CarbonInterval;
use Illuminate\Http\UploadedFile;
use Auth;
use Illuminate\Support\Facades\Storage;

class CalendarController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $calendars = Calendar::with('teamMember')->applyFilters($request->all())
                ->paginateData($limit);
            $calendarResources = CalendarResource::collection($calendars);

            $profileController = new BusinessProfileController();
            $profileResponse   = $profileController->getBusinessProfile($request);
            $profile = $profileResponse->getData(true);
            // $timezoneId = $profile['data']['company']['timezone_id'] ?? null;
            // $timezone = $timezoneId ? Timezone::find($timezoneId) : null;
            $timezoneId = $profile['data']['company']['timezone_id'] ?? null;

            if ($timezoneId) {
                $timezone = Timezone::find($timezoneId);
            } else {
                $timezone = Timezone::where('name', 'UTC')->first(); // fallback
            }

            $customMeta = [
                'company_timezone' => $timezone ? [
                    'id'           => $timezone->id,
                    'name'         => $timezone->name,
                    'offset'       => $timezone->offset ?? null,
                    'abbreviation' => $timezone->abbreviation ?? null,
                ] : null,
            ];

            return apiResponse(200, "Calendars retrieved successfully", $calendarResources, $customMeta);

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch calendars: " . $e->getMessage());
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(CalendarRequest $request)
    {
        try {
            $calendar = Calendar::createFromRequest($request);
            $calendar = new CalendarResource($calendar);

            return apiResponse(200, "Calendar saved successfully", $calendar);

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to save calendar: " . $e->getMessage());
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(Calendar $calendar)
    {
        try {
            $calendar = new CalendarResource($calendar);
            return apiResponse(200, "Calendar retrieved successfully", $calendar);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve calendar: " . $e->getMessage());
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(CalendarRequest $request, Calendar $calendar)
    {
        try {
            $calendar->updateFromRequest($request);
            $calendar = new CalendarResource($calendar);
            return apiResponse(200, "Calendar updated successfully", $calendar);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update calendar: " . $e->getMessage());
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Calendar $calendar)
    {
        try {
            $calendar->delete();
            return apiResponse(200, "Calendar deleted successfully");
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to delete calendar: " . $e->getMessage());
        }
    }

    public function duplicate($id)
    {
        try {
            $calendar = Calendar::findOrFail($id);
            $newCalendar = $calendar->replicate();
            $newCalendar->unique_id = null;

            $baseName = $calendar->name . ' Clone';
            $newName = $this->generateUniqueValue(Calendar::class, 'name', $baseName);

            $baseUrl = $calendar->custom_url . '-clone';
            $newUrl = $this->generateUniqueValue(Calendar::class, 'custom_url', $baseUrl);

            $newCalendar->name = $newName;
            $newCalendar->custom_url = $newUrl;
            $newCalendar->save();

            return apiResponse(200, "Calendar duplicated successfully", new CalendarResource($newCalendar));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to duplicate calendar: " . $e->getMessage());
        }
    }

    public function archive($id)
    {
        try {
            $calendar = Calendar::findOrFail($id);
            $calendar->is_archive = $calendar->is_archive ? 0 : 1;
            $calendar->save();

            $message = $calendar->is_archive ? 'Calendar archived successfully' : 'Calendar unarchived successfully';
            return apiResponse(200, $message, new CalendarResource($calendar));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to archive/unarchive calendar: " . $e->getMessage());
        }
    }

    public function toggleStatus($id)
    {
        try {
            $calendar = Calendar::findOrFail($id);
            $calendar->status = $calendar->status === 'active' ? 'inactive' : 'active';
            $calendar->save();

            return apiResponse(200, "Calendar status updated to {$calendar->status}", new CalendarResource($calendar));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update calendar status: " . $e->getMessage());
        }
    }

    public function updateAvailability(Request $request, $id)
    {
        try {
            $this->prepareDurations($request);

            $validated = $request->validate([
                'timezone_id' => 'required|int|max:255',
                'meeting_duration' => 'required|date_format:H:i:s',
                'slot_interval' => 'required|date_format:H:i:s',
                'weekly_availability' => 'required|array|min:1',
                'weekly_availability.*' => 'array|min:1',
                'weekly_availability.*.*.start_time' => 'required|date_format:H:i',
                'weekly_availability.*.*.end_time'   => 'required|date_format:H:i|after:weekly_availability.*.*.start_time',
            ]);

            $calendar = Calendar::findOrFail($id);

            $calendar->timezone_id = $validated['timezone_id'];
            $calendar->weekly_availability = $validated['weekly_availability'];
            $calendar->meeting_duration = $validated['meeting_duration'];
            $calendar->slot_interval = $validated['slot_interval'];
            $calendar->save();

            return apiResponse(200, "Availability updated successfully", new CalendarResource($calendar));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update availability: " . $e->getMessage());
        }
    }

    /**
     * Convert natural language durations into H:i:s format
     */
    protected function prepareDurations(Request $request)
    {
        $fields = ['meeting_duration', 'slot_interval'];

        foreach ($fields as $field) {
            if ($request->has($field) && is_string($request->$field)) {
                $value = strtolower(trim($request->$field));
                $minutes = 0;

                // Skip if already H:i:s
                if (preg_match('/^\d{2}:\d{2}:\d{2}$/', $value)) {
                    continue;
                }

                if (preg_match('/(\d+)\s*hour/', $value, $match)) {
                    $minutes += ((int) $match[1]) * 60;
                }

                if (preg_match('/(\d+)\s*minute/', $value, $match)) {
                    $minutes += (int) $match[1];
                }

                if ($minutes > 0) {
                    $formatted = sprintf('%02d:%02d:00', intdiv($minutes, 60), $minutes % 60);
                    $request->merge([$field => $formatted]);
                }
            }
        }
    }


    public function shareCalendar(Request $request, $id){
        $calendar = Calendar::findOrFail($id);

        $identifier = $request->attributes->get('requestIdentifier');
        $baseUrl = config('app.domain');
        
        return response()->json([
            'status'  => 'success',
            'message' => 'Calendar share links generated successfully.',
            'data'    => [
                'custom_url' => url('https://crm.archesconstructioncrm.com'.$calendar->custom_url.'?calendar_id='.$id),
            ]
        ]);
    }

    private function generateUniqueValue($model, $column, $baseValue)
    {
        $value = $baseValue;
        $counter = 1;

        while ($model::where($column, $value)->exists()) {
            $value = $baseValue . $counter;
            $counter++;
        }

        return $value;
    }

    public function uploadCalendarLogo(Request $request, Calendar $calendar)
    {
        try {
            $data = $request->validate([
                'logo'        => 'nullable|image|max:2048', // max 2MB, only images
                'remove_logo' => 'nullable|boolean',
            ]);

            // Remove existing logo if requested
            if ($request->remove_logo && $calendar->logo) {
                Storage::disk('public')->delete($calendar->logo);
                $data['logo'] = null;
            }

            // Upload new logo
            if ($request->hasFile('logo') && $request->file('logo') instanceof UploadedFile) {
                // Delete old logo if exists
                if ($calendar->logo) {
                    Storage::disk('public')->delete($calendar->logo);
                }

                // Store new file in public storage
                $data['logo'] = $request->file('logo')->store('calendar_logos', 'public');
            }

            unset($data['remove_logo']);

            $calendar->update($data);

            return apiResponse(200, "Calendar logo updated successfully", new CalendarResource($calendar));
            
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update calendar logo: " . $e->getMessage());
        }
    }

    public function appointmentAvailability(Request $request, $calendarId)
    {
        try {
            // ✅ Determine user timezone
            $userTimezone = $request->header('X-Timezone');

            if (!$userTimezone) {
                // Get client IP
                $ip = $request->ip();

                try {
                    // Example: Using ipapi.co free API
                    $response = Http::get("https://ipapi.co/{$ip}/json/");
                    if ($response->ok() && isset($response['timezone'])) {
                        $userTimezone = $response['timezone'];
                    } else {
                        $userTimezone = 'UTC'; // fallback
                    }
                } catch (\Exception $e) {
                    $userTimezone = 'UTC'; // fallback on API failure
                }
            }

            // Requested date in user timezone
            $requestDate = $request->query('date');
            if (!$requestDate) return apiResponse(422, 'Date is required');

            $debug = $request->query('debug', true);

            // Fetch calendar
            $calendar = Calendar::with('timezone')->findOrFail($calendarId);
            $calendarTimezone = optional($calendar->timezone)->name ?? config('app.timezone');
            $weeklyAvailability = $calendar->weekly_availability ?? [];

            $slots = [];
            $debugLog = [];

            foreach ([-1, 0, 1] as $dayOffset) {
                $carbonDate = Carbon::parse($requestDate, $userTimezone)->addDays($dayOffset);
                $dayNameCal = $carbonDate->copy()->setTimezone($calendarTimezone)->format('D');
                $dayAvailability = $weeklyAvailability[$dayNameCal] ?? [];

                foreach ($dayAvailability as $range) {
                    $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);
                    $slotInterval = $this->timeToMinutes($calendar->slot_interval ?: '30 minutes');

                    $result = $this->generateSlots(
                        $carbonDate->toDateString(),
                        $calendarTimezone,
                        $range['start_time'],
                        $range['end_time'],
                        $userTimezone,
                        $meetingDuration,
                        $slotInterval,
                        $requestDate,
                        $debug
                    );

                    $slots = array_merge($slots, $result['slots']);
                    $debugLog = array_merge($debugLog, $result['debug_log']);
                }
            }

            return response()->json([
                'code' => 200,
                'message' => empty($slots) ? 'No available slots for the selected date' : 'Availability fetched successfully',
                'data' => [
                    'calendar' => [
                        'id' => $calendar->id,
                        'name' => $calendar->name,
                        'description' => $calendar->description,
                        'meeting_duration' => $this->formatDuration($calendar->meeting_duration),
                        'slot_interval' => $this->formatDuration($calendar->slot_interval ?: '30 minutes'),
                        'timezone_id' => $calendar->timezone_id,
                        'timezone' => $calendarTimezone,
                        'weekly_availability' => $calendar->weekly_availability,
                    ],
                    'date' => $requestDate,
                    'slots' => $slots,
                    'user_timezone' => $userTimezone,
                ],
                'debug_log' => $debugLog
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }
    private function generateSlots(
        string $date,
        string $calendarTimezone,
        string $startTime,
        string $endTime,
        string $userTimezone,
        int $meetingDuration,
        int $slotInterval,
        string $requestedUserDate,
        bool $debug = false
    ) {
        $slots = [];
        $debugLog = [];

        $slotStartCal = Carbon::parse("{$date} {$startTime}", $calendarTimezone);
        $slotEndCal   = Carbon::parse("{$date} {$endTime}", $calendarTimezone);

        if ($slotEndCal->lte($slotStartCal)) {
            $slotEndCal->addDay();
        }

        $currentStart = $slotStartCal->copy();

        while ($currentStart->lt($slotEndCal)) {
            $currentEnd = $currentStart->copy()->addMinutes($meetingDuration);

            // Convert to user timezone
            $slotUserStart = $currentStart->copy()->setTimezone($userTimezone);
            $slotUserEnd   = $currentEnd->copy()->setTimezone($userTimezone);

            // ✅ Include if any part of the slot falls on requestedUserDate
            $overlaps = ($slotUserStart->toDateString() <= $requestedUserDate) &&
                        ($slotUserEnd->toDateString() >= $requestedUserDate);

            if ($debug) {
                $debugLog[] = [
                    'slotStartCal' => $slotStartCal->toDateTimeString(),
                    'slotEndCal'   => $slotEndCal->toDateTimeString(),
                    'slotUserStart' => $slotUserStart->toDateTimeString(),
                    'slotUserEnd'   => $slotUserEnd->toDateTimeString(),
                    'overlapsRequestedDate' => $overlaps,
                ];
            }

            if ($overlaps) {
                $slots[] = [
                    // Existing user timezone format (kept unchanged)
                    'start_time' => $slotUserStart->format('Y-m-d h:i A'),
                    'end_time'   => $slotUserEnd->format('Y-m-d h:i A'),

                    // ✅ Extra fields
                    'calendar_timezone_time' => [
                        'start' => $currentStart->format('Y-m-d h:i A'),
                        'end'   => $currentEnd->format('Y-m-d h:i A'),
                        'timezone' => $calendarTimezone,
                    ],
                    'user_timezone_time' => [
                        'start' => $slotUserStart->format('Y-m-d h:i A'),
                        'end'   => $slotUserEnd->format('Y-m-d h:i A'),
                        'timezone' => $userTimezone,
                    ],
                ];
            }

            $currentStart->addMinutes($slotInterval);
            if ($currentStart->gte($slotEndCal)) break;
        }

        return ['slots' => $slots, 'debug_log' => $debugLog];
    }


    private function timeToMinutes($time)
    {
        if (!$time) return 0;
        if (strpos($time, ':') !== false) {
            $parts = explode(':', $time);
            return ((int)($parts[0] ?? 0) * 60) + ((int)($parts[1] ?? 0));
        }
        if (preg_match('/(\d+)\s*hour/i', $time, $m)) return (int)$m[1] * 60;
        if (preg_match('/(\d+)\s*minute/i', $time, $m)) return (int)$m[1];
        return 0;
    }


    /**
     * Format time into human readable string
     * e.g. 00:30:00 => "30 minutes"
     */
    private function formatDuration($time)
    {
        $minutes = $this->timeToMinutes($time);

        if ($minutes < 60) {
            return $minutes . ' minutes';
        }

        $hours = floor($minutes / 60);
        $remaining = $minutes % 60;

        return $remaining > 0
            ? "{$hours}h {$remaining}m"
            : "{$hours} hours";
    }
   
}
