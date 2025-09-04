<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TimezoneRequest;
use App\Http\Resources\TimezoneResource;
use App\Models\Timezone;
use Illuminate\Http\Request;

class TimezoneController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $timezones = Timezone::applyFilters($request->all())
            ->paginateData($limit);

        $timezones = TimezoneResource::collection($timezones);

        return apiResponse(200, "Timezones retrived successfully", $timezones);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(TimezoneRequest $request)
    {
        $timezone = Timezone::createFromRequest($request);

        $timezone = new TimezoneResource($timezone);

        return apiResponse(200, "Timezone saved successfully", $timezone);
    }

    /**
     * Display the specified resource.
     */
    public function show(Timezone $timezone)
    {
        $timezone = new TimezoneResource($timezone);

        return apiResponse(200, "Timezone retrived successfully", $timezone);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(TimezoneRequest $request, Timezone $timezone)
    {
        $timezone->updateFromRequest($request);

        $timezone = new TimezoneResource($timezone);

        return apiResponse(200, "Timezone updated successfully", $timezone);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Timezone $timezone)
    {
        $timezone->delete();

        return apiResponse(200, "Timezone deleted successfully");
    }
}
