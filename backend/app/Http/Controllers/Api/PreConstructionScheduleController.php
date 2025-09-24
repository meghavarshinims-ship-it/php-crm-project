<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PreConstructionScheduleRequest;
use App\Http\Resources\PreConstructionScheduleResource;
use App\Models\Tenant\PreConstructionSchedule;
use Illuminate\Http\Request;

class PreConstructionScheduleController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $schedules = PreConstructionSchedule::with('lot')
            ->paginate($limit);

        $schedules = PreConstructionScheduleResource::collection($schedules);

        return apiResponse(200, "Pre-construction schedules retrieved successfully", $schedules);
    }

    public function store(PreConstructionScheduleRequest $request)
    {
        $schedule = PreConstructionSchedule::create($request->validated());

        $schedule = new PreConstructionScheduleResource($schedule->load('lot'));

        return apiResponse(200, "Pre-construction schedule saved successfully", $schedule);
    }

    public function show(PreConstructionSchedule $preConstructionSchedule)
    {
        $preConstructionSchedule = new PreConstructionScheduleResource($preConstructionSchedule->load('lot'));

        return apiResponse(200, "Pre-construction schedule retrieved successfully", $preConstructionSchedule);
    }

    public function update(PreConstructionScheduleRequest $request, PreConstructionSchedule $preConstructionSchedule)
    {
        $preConstructionSchedule->update($request->validated());

        $preConstructionSchedule = new PreConstructionScheduleResource($preConstructionSchedule->load('lot'));

        return apiResponse(200, "Pre-construction schedule updated successfully", $preConstructionSchedule);
    }

    public function destroy(PreConstructionSchedule $preConstructionSchedule)
    {
        $preConstructionSchedule->delete();

        return apiResponse(200, "Pre-construction schedule deleted successfully");
    }
}