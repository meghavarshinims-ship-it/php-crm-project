<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarRequest;
use App\Http\Resources\CalendarResource;
use App\Models\Tenant\Calendar;
use Illuminate\Http\Request;

class CalendarController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $calendars = Calendar::applyFilters($request->all())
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
        $validated = $request->validate([
            'timezone_id' => 'required|int|max:255',
            'weekly_availability' => 'required|array|min:1',
            'weekly_availability.*' => 'array|min:1',
            'weekly_availability.*.*.start_time' => 'required|date_format:H:i',
            'weekly_availability.*.*.end_time'   => 'required|date_format:H:i|after:weekly_availability.*.*.start_time',
        ]);

        $calendar = Calendar::findOrFail($id);

        $calendar->timezone_id = $validated['timezone_id'];
        $calendar->weekly_availability = $validated['weekly_availability'];
        $calendar->save();

        return apiResponse(200, "Availability updated successfully", new CalendarResource($calendar));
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
}
