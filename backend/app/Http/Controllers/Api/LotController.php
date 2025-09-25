<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LotRequest;
use App\Http\Resources\LotResource;
use App\Models\Tenant\Lot;
use Illuminate\Http\Request;

class LotController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $lots = Lot::with(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus'])
            ->applyFilters($request->all())
            ->paginateData($limit);

        $lots = LotResource::collection($lots);

        return apiResponse(200, "Lots retrieved successfully", $lots);
    }

    public function store(LotRequest $request)
    {
        $lot = Lot::create($request->validated());

        // Create related records if data is provided
        if ($request->has('construction_tracking')) {
            $lot->constructionTracking()->create($request->construction_tracking);
        }

        if ($request->has('pre_construction_schedule')) {
            $lot->preConstructionSchedule()->create($request->pre_construction_schedule);
        }
        if ($request->design_document) {
            $lot->addMediaFromRequest('design_document')->toMediaCollection("design_document");
        }

        if ($request->lot_image) {
            $lot->addMediaFromRequest('lot_image')->toMediaCollection("lot_image");
        }
        $lot = new LotResource($lot->load(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus']));

        return apiResponse(200, "Lot saved successfully", $lot);
    }

    public function show(Lot $lot)
    {
        $lot = new LotResource($lot->load(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus']));

        return apiResponse(200, "Lot retrieved successfully", $lot);
    }

    public function update(LotRequest $request, Lot $lot)
    {
        $lot->update($request->validated());

        // Update related records
        if ($request->has('construction_tracking')) {
            $lot->constructionTracking()->updateOrCreate(
                ['lot_id' => $lot->id],
                $request->construction_tracking
            );
        }

        if ($request->has('pre_construction_schedule')) {
            $lot->preConstructionSchedule()->updateOrCreate(
                ['lot_id' => $lot->id],
                $request->pre_construction_schedule
            );
        }

        $lot = new LotResource($lot->load(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus']));

        return apiResponse(200, "Lot updated successfully", $lot);
    }

    public function destroy(Lot $lot)
    {
        $lot->delete();

        return apiResponse(200, "Lot deleted successfully");
    }

    public function qmiLots(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $lots = Lot::where('is_qmi',1)->where('lot_status_id','!=',4)->with(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus'])
                ->applyFilters($request->all())
                ->paginateData($limit);

        $lots = LotResource::collection($lots);

        return apiResponse(200, "Qmi Lots retrieved successfully", $lots);
    }
}