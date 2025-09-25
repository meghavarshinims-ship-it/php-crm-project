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
            $ip = $request->ip();

            // Local development fallback
            if ($ip === '::1' || $ip === '127.0.0.1') {
                $ip = '8.8.8.8'; // example public IP for testing
            }

            // Detect user timezone from IP
            $response = Http::get("http://ip-api.com/json/{$ip}?fields=status,message,timezone");
            $data = $response->json();
            $userTimezone = (isset($data['status']) && $data['status'] === 'success')
                ? $data['timezone']
                : 'UTC';
            echo $userTimezone;

            $date = $request->query('date'); // e.g. 2025-09-15
            if (!$date) return apiResponse(422, 'Date is required');

            $calendar = Calendar::with('timezone')->findOrFail($calendarId);
            $calendarTimezone = optional($calendar->timezone)->name ?? config('app.timezone');
            echo $calendarTimezone;
            // Work in calendar timezone for availability
            $carbonDate = Carbon::parse($date, $calendarTimezone);
            $dayName = $carbonDate->format('D');

            $weeklyAvailability = $calendar->weekly_availability ?? [];
            $dayAvailability = $weeklyAvailability[$dayName] ?? [];

            $slots = [];

            if (!empty($dayAvailability)) {
                $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);
                $slotInterval    = $this->timeToMinutes($calendar->slot_interval ?? '00:30:00');

                foreach ($dayAvailability as $range) {
                    // Always define slot range in calendar timezone
                    $startCal = Carbon::parse("{$date} {$range['start_time']}", $calendarTimezone);
                    $endCal   = Carbon::parse("{$date} {$range['end_time']}", $calendarTimezone);
                    echo $startCal;
                    echo $endCal;
                    while ($startCal->copy()->addMinutes($meetingDuration)->lte($endCal)) {
                        $slotEndCal = $startCal->copy()->addMinutes($meetingDuration);
                        echo $slotEndCal;
                        // Check overlapping appointments in calendar timezone
                        $isBooked = CalendarAppointment::where('calendar_id', $calendar->id)
                            ->where('record_status', 1)
                            ->where(function ($q) use ($startCal, $slotEndCal) {
                                $q->where('start_time', '<', $slotEndCal)
                                ->where('end_time', '>', $startCal);
                            })->exists();
                            dd($isBooked);
                        if (!$isBooked) {
                            // Convert this slot to user timezone for display
                            $slots[] = [
                                'start_time' => $startCal->copy()->setTimezone($userTimezone)->format('h:i A'),
                                'end_time'   => $slotEndCal->copy()->setTimezone($userTimezone)->format('h:i A'),
                            ];
                        }
                        
                        // Move to next slot (calendar TZ)
                        $startCal->addMinutes($slotInterval);
                    }
                }
            }

            $calendarData = [
                'id'                 => $calendar->id,
                'name'               => $calendar->name,
                'description'        => $calendar->description,
                'meeting_duration'   => $this->formatDuration($calendar->meeting_duration),
                'slot_interval'      => $this->formatDuration($calendar->slot_interval),
                'timezone_id'        => $calendar->timezone_id,
                'timezone'           => $calendarTimezone,
                'meeting_colour'     => $calendar->meeting_colour,
                'calendar_type'      => $calendar->type,
                'logo'               => $calendar->logo,
                'weekly_availability'=> $calendar->weekly_availability,
            ];

            return response()->json([
                'code' => 200,
                'message' => empty($slots)
                    ? 'No available slots for the selected date'
                    : 'Availability fetched successfully',
                'data' => [
                    'calendar'       => $calendarData,
                    'date'           => $date,
                    'slots'          => $slots,
                    'available_days' => array_keys($weeklyAvailability),
                    'user_timezone'  => $userTimezone,
                ]
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch appointment availability: " . $e->getMessage());
        }
    }


   
    /**
     * Convert TIME (H:i:s) to minutes
     */
    private function timeToMinutes($time)
    {
        if (!$time) {
            return 0;
        }

        $parts = explode(':', $time); // H:i:s
        $hours = (int) $parts[0];
        $minutes = (int) $parts[1];

        return ($hours * 60) + $minutes;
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
