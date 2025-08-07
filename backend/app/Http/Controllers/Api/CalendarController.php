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
}
