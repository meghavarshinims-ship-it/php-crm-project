<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarRequest;
use App\Http\Resources\CalendarResource;
use App\Models\Tenant\Calendar;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class CalendarController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $calendars = Calendar::with('teamMember')->applyFilters($request->all())
            ->paginateData($limit);
        $calendars = CalendarResource::collection($calendars);

        return apiResponse(200, "Calendars retrived successfully", $calendars);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(CalendarRequest $request)
    {
        $calendar = Calendar::createFromRequest($request);

        $calendar = new CalendarResource($calendar);

        return apiResponse(200, "Calendar saved successfully", $calendar);
    }

    /**
     * Display the specified resource.
     */
    public function show(Calendar $calendar)
    {
        $calendar = new CalendarResource($calendar);

        return apiResponse(200, "Calendar retrived successfully", $calendar);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(CalendarRequest $request, Calendar $calendar)
    {
        $calendar->updateFromRequest($request);

        $calendar = new CalendarResource($calendar);

        return apiResponse(200, "Calendar updated successfully", $calendar);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Calendar $calendar)
    {
        $calendar->delete();

        return apiResponse(200, "Calendar deleted successfully");
    }

    public function duplicate($id)
    {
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
    }

    public function archive($id)
    {
        $calendar = Calendar::findOrFail($id);

        // Toggle archive flag
        $calendar->is_archive = $calendar->is_archive ? 0 : 1;
        $calendar->save();

        $message = $calendar->is_archive ? 'Calendar archived successfully' : 'Calendar unarchived successfully';

        return apiResponse(200, $message, new CalendarResource($calendar));
    }

    public function toggleStatus($id)
    {
        $calendar = Calendar::findOrFail($id);
        $calendar->status = $calendar->status === 'active' ? 'inactive' : 'active';
        $calendar->save();

        return apiResponse(200, "Calendar status updated to {$calendar->status}", new CalendarResource($calendar));
    }

    public function updateAvailability(Request $request, $id)
    {
        // Prepare string durations (like "30 minutes") into H:i:s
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
        $calendar->meeting_duration = $validated['meeting_duration']; // "HH:MM:SS"
        $calendar->slot_interval = $validated['slot_interval'];       // "HH:MM:SS"
        $calendar->save();

        return apiResponse(200, "Availability updated successfully", new CalendarResource($calendar));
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


    public function shareCalendar($id){
        $calendar = Calendar::findOrFail($id);

        $baseUrl = config('app.url');

        return response()->json([
            'status'  => 'success',
            'message' => 'Calendar share links generated successfully.',
            'data'    => [
                'scheduling_link' => $baseUrl . '/schedule/' . $calendar->custom_url,
                'permanent_link'  => $baseUrl . '/calendar/' . $calendar->unique_id,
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
        $data = $request->validate([
            'logo'        => 'nullable|image|max:2048', // max 2MB, only images
            'remove_logo' => 'nullable|boolean',
        ]);

        // ✅ Remove existing logo if requested
        if ($request->remove_logo && $calendar->logo) {
            Storage::disk('public')->delete($calendar->logo);
            $data['logo'] = null;
        }

        // ✅ Upload new logo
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
    }
}
