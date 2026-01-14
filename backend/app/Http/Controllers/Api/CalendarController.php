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
use App\Helpers\DynamicTranslator;

class CalendarController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $lang = $request->get('lang', 'en');
            $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
            $admin_user = 0;
            if(auth()->user()->role->slug == "super_admin" || auth()->user()->role->slug == "administrator"){
                $admin_user = 1;
            }
            
            $employee_details = [];
            if(auth()->user()){
                $employee_details['id'] = auth()->user()->id;
                $employee_details['email'] = auth()->user()->work_email;
                $employee_details['username'] = auth()->user()->username;
                $employee_details['name'] = auth()->user()->first_name.' '.auth()->user()->last_name ?? '';

            }
            if(!$admin_user){
                 $request->merge(['team_member' => auth()->user()->id]);
            }
            $calendars = Calendar::with('teamMember')->applyFilters($request->all())
                ->paginateData($limit);
            $calendarResources = CalendarResource::collection($calendars);

            $ip = $request->ip();

            // Handle localhost or LAN IPs
            if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.') ) {
                // Get your public IP for accurate location
                $ipResponse = \Illuminate\Support\Facades\Http::timeout(5)->get('https://api.ipify.org?format=json');
                if ($ipResponse->ok()) {
                    $ip = $ipResponse->json()['ip'] ?? $ip;
                } else {
                    // fallback to machine’s LAN IP
                    $ip = getHostByName(getHostName());
                }
            }

            $locationDetails = getLocationDetailsBasesOnIP($ip);
            // dd($locationDetails);
            $timezoneName = $locationDetails['timezone'] ?? config('app.timezone');
            $timezone = Timezone::where('name', $timezoneName)->first();

            $customMeta = [
                'company_timezone' => $timezone ? [
                    'id'           => $timezone->id,
                    'name'         => $timezone->name,
                    'offset'       => $timezone->offset ?? null,
                    'abbreviation' => $timezone->abbreviation ?? null,
                ] : null,
                'id_admin_user' => $admin_user,
                'employee_details'  => $employee_details

            ];


            return apiResponse(200, "Calendars retrieved successfully", $calendarResources, $customMeta);

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch calendars: " . $e->getMessage());
        }
    }
    public function dropdown(Request $request)
    {
        try {
            $lang = $request->get('lang', 'en');
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $request->merge([
                'translation' => true,
                'lang' => $lang,
                'view' => 'dropdown'
            ]);
            $admin_user = 0;
            if (auth()->user()->role->slug == "super_admin" || auth()->user()->role->slug == "administrator") {
                $admin_user = 1;
            }

            if (!$admin_user) {
                $request->merge(['team_member' => auth()->user()->id]);
            }
            $calendars = Calendar::applyFilters($request->all())
                ->paginateData($limit);
            
            return apiResponse(200, "Calendars retrieved successfully", CalendarResource::collection($calendars));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch calendars: " . $e->getMessage());
        }
    }

    public function getCalendarsDetails(Request $request)
    {
        try {
            $lang = $request->get('lang', 'en');
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $admin_user = 0;
            
            $calendars = Calendar::applyFilters($request->all())
                ->paginateData($limit);

            
            $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);

            $calendarResources = CalendarResource::collection($calendars);

            // --- existing timezone logic unchanged ---
            $ip = $request->ip();

            if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
                $ipResponse = \Illuminate\Support\Facades\Http::timeout(5)->get('https://api.ipify.org?format=json');
                $ip = $ipResponse->ok()
                    ? ($ipResponse->json()['ip'] ?? $ip)
                    : getHostByName(getHostName());
            }

            $locationDetails = getLocationDetailsBasesOnIP($ip);
            $timezoneName = $locationDetails['timezone'] ?? config('app.timezone');
            $timezone = Timezone::where('name', $timezoneName)->first();

            $customMeta = [
                'company_timezone' => $timezone ? [
                    'id' => $timezone->id,
                    'name' => $timezone->name,
                    'offset' => $timezone->offset ?? null,
                    'abbreviation' => $timezone->abbreviation ?? null,
                ] : null,
            ];

            return apiResponse(200, "Calendars retrieved successfully", $calendarResources, $customMeta);

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch calendars: " . $e->getMessage());
        }
    }
    public function list(Request $request)
    {
        try {
            $lang = $request->get('lang', 'en');
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            
            $calendars = Calendar::applyFilters($request->all())
                ->paginateData($limit);
            
            $request->merge([
                'translation' => true,
                'lang' => $lang,
                'view' => 'list'
            ]);

            $calendarResources = CalendarResource::collection($calendars);

            

            return apiResponse(200, "Calendars retrieved successfully", $calendarResources);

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
            $calendar->appointments()->delete();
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
                'custom_url' => $calendar->custom_url,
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
        $tenantIdentifier = getCurrentTenant();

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
                $data['logo'] = $request->file('logo')->store("{$tenantIdentifier}/calendar_logos", 'public');
            }

            unset($data['remove_logo']);

            $calendar->update($data);

            return apiResponse(200, "Calendar logo updated successfully", new CalendarResource($calendar));
            
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update calendar logo: " . $e->getMessage());
        }
    }

    // public function appointmentAvailability(Request $request, $calendarId)
    // {
    //     try {
    //         // ✅ Determine user timezone
    //         $userTimezone = $request->header('X-Timezone');

    //         if (!$userTimezone) {
    //             // Get client IP
    //             $ip = $request->ip();

    //             try {
    //                 // Example: Using ipapi.co free API
    //                 $response = Http::get("https://ipapi.co/{$ip}/json/");
    //                 if ($response->ok() && isset($response['timezone'])) {
    //                     $userTimezone = $response['timezone'];
    //                 } else {
    //                     $userTimezone = 'UTC'; // fallback
    //                 }
    //             } catch (\Exception $e) {
    //                 $userTimezone = 'UTC'; // fallback on API failure
    //             }
    //         }

    //         // Requested date in user timezone
    //         $requestDate = $request->query('date');
    //         if (!$requestDate) return apiResponse(422, 'Date is required');

    //         $debug = $request->query('debug', true);

    //         // Fetch calendar
    //         $calendar = Calendar::with('timezone')->findOrFail($calendarId);
    //         $calendarTimezone = optional($calendar->timezone)->name ?? config('app.timezone');
    //         $weeklyAvailability = $calendar->weekly_availability ?? [];

    //         $slots = [];
    //         $debugLog = [];

    //         foreach ([-1, 0, 1] as $dayOffset) {
    //             $carbonDate = Carbon::parse($requestDate, $userTimezone)->addDays($dayOffset);
    //             $dayNameCal = $carbonDate->copy()->setTimezone($calendarTimezone)->format('D');
    //             $dayAvailability = $weeklyAvailability[$dayNameCal] ?? [];

    //             foreach ($dayAvailability as $range) {
    //                 $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);
    //                 $slotInterval = $this->timeToMinutes($calendar->slot_interval ?: '30 minutes');

    //                 $result = $this->generateSlots(
    //                     $carbonDate->toDateString(),
    //                     $calendarTimezone,
    //                     $range['start_time'],
    //                     $range['end_time'],
    //                     $userTimezone,
    //                     $meetingDuration,
    //                     $slotInterval,
    //                     $requestDate,
    //                     $debug
    //                 );

    //                 $slots = array_merge($slots, $result['slots']);
    //                 $debugLog = array_merge($debugLog, $result['debug_log']);
    //             }
    //         }

    //         return response()->json([
    //             'code' => 200,
    //             'message' => empty($slots) ? 'No available slots for the selected date' : 'Availability fetched successfully',
    //             'data' => [
    //                 'calendar' => [
    //                     'id' => $calendar->id,
    //                     'name' => $calendar->name,
    //                     'description' => $calendar->description,
    //                     'meeting_duration' => $this->formatDuration($calendar->meeting_duration),
    //                     'slot_interval' => $this->formatDuration($calendar->slot_interval ?: '30 minutes'),
    //                     'timezone_id' => $calendar->timezone_id,
    //                     'timezone' => $calendarTimezone,
    //                     'weekly_availability' => $calendar->weekly_availability,
    //                 ],
    //                 'date' => $requestDate,
    //                 'slots' => $slots,
    //                 'user_timezone' => $userTimezone,
    //             ],
    //             'debug_log' => $debugLog
    //         ]);

    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'error' => $e->getMessage(),
    //             'trace' => $e->getTraceAsString()
    //         ], 500);
    //     }
    // }
    // private function generateSlots(
    //     string $date,
    //     string $calendarTimezone,
    //     string $startTime,
    //     string $endTime,
    //     string $userTimezone,
    //     int $meetingDuration,
    //     int $slotInterval,
    //     string $requestedUserDate,
    //     bool $debug = false
    // ) {
    //     $slots = [];
    //     $debugLog = [];

    //     $slotStartCal = Carbon::parse("{$date} {$startTime}", $calendarTimezone);
    //     $slotEndCal   = Carbon::parse("{$date} {$endTime}", $calendarTimezone);

    //     if ($slotEndCal->lte($slotStartCal)) {
    //         $slotEndCal->addDay();
    //     }

    //     $currentStart = $slotStartCal->copy();

    //     while ($currentStart->lt($slotEndCal)) {
    //         $currentEnd = $currentStart->copy()->addMinutes($meetingDuration);

    //         // Convert to user timezone
    //         $slotUserStart = $currentStart->copy()->setTimezone($userTimezone);
    //         $slotUserEnd   = $currentEnd->copy()->setTimezone($userTimezone);

    //         // ✅ Include if any part of the slot falls on requestedUserDate
    //         $overlaps = ($slotUserStart->toDateString() <= $requestedUserDate) &&
    //                     ($slotUserEnd->toDateString() >= $requestedUserDate);

    //         if ($debug) {
    //             $debugLog[] = [
    //                 'slotStartCal' => $slotStartCal->toDateTimeString(),
    //                 'slotEndCal'   => $slotEndCal->toDateTimeString(),
    //                 'slotUserStart' => $slotUserStart->toDateTimeString(),
    //                 'slotUserEnd'   => $slotUserEnd->toDateTimeString(),
    //                 'overlapsRequestedDate' => $overlaps,
    //             ];
    //         }

    //         if ($overlaps) {
    //             $slots[] = [
    //                 // Existing user timezone format (kept unchanged)
    //                 'start_time' => $slotUserStart->format('Y-m-d h:i A'),
    //                 'end_time'   => $slotUserEnd->format('Y-m-d h:i A'),

    //                 // ✅ Extra fields
    //                 'calendar_timezone_time' => [
    //                     'start' => $currentStart->format('Y-m-d h:i A'),
    //                     'end'   => $currentEnd->format('Y-m-d h:i A'),
    //                     'timezone' => $calendarTimezone,
    //                 ],
    //                 'user_timezone_time' => [
    //                     'start' => $slotUserStart->format('Y-m-d h:i A'),
    //                     'end'   => $slotUserEnd->format('Y-m-d h:i A'),
    //                     'timezone' => $userTimezone,
    //                 ],
    //             ];
    //         }

    //         $currentStart->addMinutes($slotInterval);
    //         if ($currentStart->gte($slotEndCal)) break;
    //     }

    //     return ['slots' => $slots, 'debug_log' => $debugLog];
    // }

    //correct slot change code
    // public function appointmentAvailability(Request $request, $calendarId)
    // {
    //     try {
    //         // ✅ Determine user timezone
    //         $userTimezone = $request->header('X-Timezone');

    //         if (!$userTimezone) {
    //             $ip = $request->ip();

    //             try {
    //                 $response = Http::get("https://ipapi.co/{$ip}/json/");
    //                 if ($response->ok() && isset($response['timezone'])) {
    //                     $userTimezone = $response['timezone'];
    //                 } else {
    //                     $userTimezone = 'UTC';
    //                 }
    //             } catch (\Exception $e) {
    //                 $userTimezone = 'UTC';
    //             }
    //         }

    //         // Requested date in user timezone
    //         $requestDate = $request->query('date');
    //         if (!$requestDate) return apiResponse(422, 'Date is required');

    //         $debug = $request->query('debug', true);

    //         // Fetch calendar
    //         $calendar = Calendar::with('timezone')->findOrFail($calendarId);
    //         $calendarTimezone = optional($calendar->timezone)->name ?? config('app.timezone');
    //         $weeklyAvailability = $calendar->weekly_availability ?? [];

    //         $slots = [];
    //         $debugLog = [];

    //         // ✅ FIXED: Loop over calendar timezone to match availability correctly
    //         foreach ([-1, 0, 1] as $dayOffset) {
    //             // Use calendar timezone here
    //             $carbonDate = Carbon::parse($requestDate, $calendarTimezone)->addDays($dayOffset);
    //             $dayNameCal = $carbonDate->format('D');
    //             $dayAvailability = $weeklyAvailability[$dayNameCal] ?? [];

    //             foreach ($dayAvailability as $range) {
    //                 $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);
    //                 $slotInterval = $this->timeToMinutes($calendar->slot_interval ?: '30 minutes');

    //                 $result = $this->generateSlots(
    //                     $carbonDate->toDateString(),
    //                     $calendarTimezone,
    //                     $range['start_time'],
    //                     $range['end_time'],
    //                     $userTimezone,
    //                     $meetingDuration,
    //                     $slotInterval,
    //                     $requestDate,
    //                     $debug
    //                 );

    //                 $slots = array_merge($slots, $result['slots']);
    //                 $debugLog = array_merge($debugLog, $result['debug_log']);
    //             }
    //         }

    //         return response()->json([
    //             'code' => 200,
    //             'message' => empty($slots) ? 'No available slots for the selected date' : 'Availability fetched successfully',
    //             'data' => [
    //                 'calendar' => [
    //                     'id' => $calendar->id,
    //                     'name' => $calendar->name,
    //                     'description' => $calendar->description,
    //                     'meeting_duration' => $this->formatDuration($calendar->meeting_duration),
    //                     'slot_interval' => $this->formatDuration($calendar->slot_interval ?: '30 minutes'),
    //                     'timezone_id' => $calendar->timezone_id,
    //                     'timezone' => $calendarTimezone,
    //                     'weekly_availability' => $calendar->weekly_availability,
    //                 ],
    //                 'date' => $requestDate,
    //                 'slots' => $slots,
    //                 'user_timezone' => $userTimezone,
    //             ],
    //             'debug_log' => $debugLog
    //         ]);

    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'error' => $e->getMessage(),
    //             'trace' => $e->getTraceAsString()
    //         ], 500);
    //     }
    // }

    // private function generateSlots(
    //     string $date,
    //     string $calendarTimezone,
    //     string $startTime,
    //     string $endTime,
    //     string $userTimezone,
    //     int $meetingDuration,
    //     int $slotInterval,
    //     string $requestedUserDate,
    //     bool $debug = false
    // ) {
    //     $slots = [];
    //     $debugLog = [];

    //     $slotStartCal = Carbon::parse("{$date} {$startTime}", $calendarTimezone);
    //     $slotEndCal   = Carbon::parse("{$date} {$endTime}", $calendarTimezone);

    //     if ($slotEndCal->lte($slotStartCal)) {
    //         $slotEndCal->addDay();
    //     }

    //     $currentStart = $slotStartCal->copy();

    //     while ($currentStart->lt($slotEndCal)) {
    //         $currentEnd = $currentStart->copy()->addMinutes($meetingDuration);

    //         // Convert to user timezone
    //         $slotUserStart = $currentStart->copy()->setTimezone($userTimezone);
    //         $slotUserEnd   = $currentEnd->copy()->setTimezone($userTimezone);

    //         // ✅ Include if any part of the slot falls on requestedUserDate
    //         $overlaps = ($slotUserStart->toDateString() <= $requestedUserDate) &&
    //                     ($slotUserEnd->toDateString() >= $requestedUserDate);

    //         if ($debug) {
    //             $debugLog[] = [
    //                 'slotStartCal' => $slotStartCal->toDateTimeString(),
    //                 'slotEndCal'   => $slotEndCal->toDateTimeString(),
    //                 'slotUserStart' => $slotUserStart->toDateTimeString(),
    //                 'slotUserEnd'   => $slotUserEnd->toDateTimeString(),
    //                 'overlapsRequestedDate' => $overlaps,
    //             ];
    //         }

    //         if ($overlaps) {
    //             $slots[] = [
    //                 // Existing user timezone format (kept unchanged)
    //                 'start_time' => $slotUserStart->format('Y-m-d h:i A'),
    //                 'end_time'   => $slotUserEnd->format('Y-m-d h:i A'),

    //                 // ✅ Extra fields
    //                 'calendar_timezone_time' => [
    //                     'start' => $currentStart->format('Y-m-d h:i A'),
    //                     'end'   => $currentEnd->format('Y-m-d h:i A'),
    //                     'timezone' => $calendarTimezone,
    //                 ],
    //                 'user_timezone_time' => [
    //                     'start' => $slotUserStart->format('Y-m-d h:i A'),
    //                     'end'   => $slotUserEnd->format('Y-m-d h:i A'),
    //                     'timezone' => $userTimezone,
    //                 ],
    //             ];
    //         }

    //         $currentStart->addMinutes($slotInterval);
    //         if ($currentStart->gte($slotEndCal)) break;
    //     }

    //     return ['slots' => $slots, 'debug_log' => $debugLog];
    // }
    public function appointmentAvailabilitySlug(Request $request, $calendarSlug)
    {
        try {
            $userTimezone = $request->query('timezone');

                if (!$userTimezone) {
                    $ip = $request->ip();

                    // Handle localhost or LAN IPs
                    if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.') ) {
                        // Get your public IP for accurate location
                        $ipResponse = \Illuminate\Support\Facades\Http::timeout(5)->get('https://api.ipify.org?format=json');
                        if ($ipResponse->ok()) {
                            $ip = $ipResponse->json()['ip'] ?? $ip;
                        } else {
                            // fallback to machine’s LAN IP
                            $ip = getHostByName(getHostName());
                        }
                    }

                    $locationDetails = getLocationDetailsBasesOnIP($ip);
                    $userTimezone = $locationDetails['timezone'] ?? config('app.timezone');
                }

                $requestDate = $request->query('date');
                if (!$requestDate) return apiResponse(422, 'Date is required');

                $debug = $request->query('debug', true);

                $calendar = Calendar::with('timezone')->where('custom_url', '/'.$calendarSlug)->first();
                $calendarTimezone = optional($calendar->timezone)->name ?? config('app.timezone');
                $weeklyAvailability = $calendar->weekly_availability ?? [];

                $slots = [];
                $debugLog = [];

                foreach ([-1, 0, 1] as $dayOffset) {
                    $carbonDate = Carbon::parse($requestDate, $calendarTimezone)->addDays($dayOffset);
                    $dayNameCal = $carbonDate->format('D');
                    $dayAvailability = $weeklyAvailability[$dayNameCal] ?? [];

                    foreach ($dayAvailability as $range) {
                        $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);
                        $slotInterval = $this->timeToMinutes($calendar->slot_interval ?: '30 minutes');

                        $result = $this->generateSlots(
                            $calendar->id,                   // Pass calendar ID here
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

    public function appointmentAvailability(Request $request, $calendarId)
    {
        try {
            $userTimezone = $request->query('timezone');

                if (!$userTimezone) {
                    $ip = $request->ip();

                    // Handle localhost or LAN IPs
                    if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.') ) {
                        // Get your public IP for accurate location
                        $ipResponse = \Illuminate\Support\Facades\Http::timeout(5)->get('https://api.ipify.org?format=json');
                        if ($ipResponse->ok()) {
                            $ip = $ipResponse->json()['ip'] ?? $ip;
                        } else {
                            // fallback to machine’s LAN IP
                            $ip = getHostByName(getHostName());
                        }
                    }

                    $locationDetails = getLocationDetailsBasesOnIP($ip);
                    $userTimezone = $locationDetails['timezone'] ?? config('app.timezone');
                }

                $requestDate = $request->query('date');
                if (!$requestDate) return apiResponse(422, 'Date is required');

                $debug = $request->query('debug', true);

                $calendar = Calendar::with('timezone')->findOrFail($calendarId);
                $calendarTimezone = optional($calendar->timezone)->name ?? config('app.timezone');
                $weeklyAvailability = $calendar->weekly_availability ?? [];

                $slots = [];
                $debugLog = [];

                foreach ([-1, 0, 1] as $dayOffset) {
                    $carbonDate = Carbon::parse($requestDate, $calendarTimezone)->addDays($dayOffset);
                    $dayNameCal = $carbonDate->format('D');
                    $dayAvailability = $weeklyAvailability[$dayNameCal] ?? [];

                    foreach ($dayAvailability as $range) {
                        $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);
                        $slotInterval = $this->timeToMinutes($calendar->slot_interval ?: '30 minutes');

                        $result = $this->generateSlots(
                            $calendar->id,                   // Pass calendar ID here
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
                        // 'weekly_availability' => $calendar->weekly_availability,
                    ],
                    'date' => $requestDate,
                    'slots' => $slots,
                    'user_timezone' => $userTimezone,
                ],
                // 'debug_log' => $debugLog
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }

    protected function generateSlots(
        int $calendarId,
        string $date,
        string $calendarTimezone,
        string $rangeStart,
        string $rangeEnd,
        string $userTimezone,
        int $meetingDuration,
        int $slotInterval,
        string $requestedDate,
        bool $debug = false
    ) {
        $slots = [];
        $debugLog = [];

        // Parse range start/end in calendar timezone
        $start = Carbon::parse("{$date} {$rangeStart}", $calendarTimezone);
        $end = Carbon::parse("{$date} {$rangeEnd}", $calendarTimezone);

        // Fetch existing appointments for that calendar overlapping this date
        // We fetch in UTC, but convert them into calendar timezone for comparison
        $existingAppts = CalendarAppointment::where('calendar_id', $calendarId)
            ->where('record_status', 1)
            // find those whose UTC time overlaps this date’s window
            ->where(function($q) use ($start, $end, $calendarTimezone) {
                // convert slot window boundaries to UTC
                $slotWindowStartUtc = $start->copy()->setTimezone('UTC');
                $slotWindowEndUtc = $end->copy()->setTimezone('UTC');
                $q->where('start_time', '<', $slotWindowEndUtc)
                ->where('end_time', '>', $slotWindowStartUtc);
            })
            ->get();

        while ($start->copy()->addMinutes($meetingDuration) <= $end) {
            $slotEnd = $start->copy()->addMinutes($meetingDuration);

            // Check if this candidate slot overlaps any existing appointment
            $overlapsBooked = $existingAppts->contains(function ($appt) use ($start, $slotEnd, $calendarTimezone) {
                // convert existing appt UTC times to calendar timezone for comparison
                $apptStartCal = Carbon::parse($appt->start_time, 'UTC')->setTimezone($calendarTimezone);
                $apptEndCal = Carbon::parse($appt->end_time, 'UTC')->setTimezone($calendarTimezone);

                // Overlap condition
                return $apptStartCal < $slotEnd && $apptEndCal > $start;
            });

            // Convert to user timezone
            $slotUserStart = $start->copy()->setTimezone($userTimezone);
            $slotUserEnd   = $slotEnd->copy()->setTimezone($userTimezone);

            $overlapsRequestedDate = ($slotUserStart->toDateString() === $requestedDate);

            if ($debug) {
                $debugLog[] = [
                    'slotStartCal' => $start->toDateTimeString(),
                    'slotEndCal'   => $slotEnd->toDateTimeString(),
                    'slotUserStart' => $slotUserStart->toDateTimeString(),
                    'slotUserEnd'   => $slotUserEnd->toDateTimeString(),
                    'overlapsRequestedDate' => $overlapsRequestedDate,
                    'isBooked' => $overlapsBooked,
                ];
            }

            if (!$overlapsBooked && $overlapsRequestedDate) {
                $slots[] = [
                    'start_time' => $slotUserStart->format('Y-m-d h:i A'),
                    'end_time'   => $slotUserEnd->format('Y-m-d h:i A'),
                    'calendar_timezone_time' => [
                        'start' => $start->format('Y-m-d h:i A'),
                        'end'   => $slotEnd->format('Y-m-d h:i A'),
                        'timezone' => $calendarTimezone,
                    ],
                    'user_timezone_time' => [
                        'start' => $slotUserStart->format('Y-m-d h:i A'),
                        'end'   => $slotUserEnd->format('Y-m-d h:i A'),
                        'timezone' => $userTimezone,
                    ],
                ];
            }

            $start->addMinutes($slotInterval);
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

    public function slots(Request $request, Calendar $calendar)
    {
        try {
            $date = $request->query('date', Carbon::now()->toDateString());
            $userTz = $request->query('user_timezone', config('app.timezone'));

            // validate date format quickly
            try {
                Carbon::createFromFormat('Y-m-d', $date);
            } catch (\Exception $e) {
                return apiResponse(422, "Invalid date format. Use Y-m-d (e.g. 2025-10-20).");
            }

            // Ensure calendar has timezone relation loaded
            $calendar->load('timezone');

            $slots = $calendar->generateSlotsForDate($date, $userTz);

            return apiResponse(200, "Slots generated for {$date} (user timezone: {$userTz})", $slots);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to generate slots: " . $e->getMessage());
        }
    }
   
}
