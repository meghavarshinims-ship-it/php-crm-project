<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ConstructionTrackingRequest;
use App\Http\Resources\ConstructionTrackingResource;
use App\Models\Tenant\ConstructionTracking;
use Illuminate\Http\Request;

class ConstructionTrackingController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $trackings = ConstructionTracking::with(['lot', 'supervisor'])
            ->paginate($limit);

        $trackings = ConstructionTrackingResource::collection($trackings);

        return apiResponse(200, "Construction trackings retrieved successfully", $trackings);
    }

    public function store(ConstructionTrackingRequest $request)
    {
        $tracking = ConstructionTracking::create($request->validated());

        $tracking = new ConstructionTrackingResource($tracking->load(['lot', 'supervisor']));

        return apiResponse(200, "Construction tracking saved successfully", $tracking);
    }

    public function show(ConstructionTracking $constructionTracking)
    {
        $constructionTracking = new ConstructionTrackingResource($constructionTracking->load(['lot', 'supervisor']));

        return apiResponse(200, "Construction tracking retrieved successfully", $constructionTracking);
    }

    public function update(ConstructionTrackingRequest $request, ConstructionTracking $constructionTracking)
    {
        $constructionTracking->update($request->validated());

        $constructionTracking = new ConstructionTrackingResource($constructionTracking->load(['lot', 'supervisor']));

        return apiResponse(200, "Construction tracking updated successfully", $constructionTracking);
    }

    public function destroy(ConstructionTracking $constructionTracking)
    {
        $constructionTracking->delete();

        return apiResponse(200, "Construction tracking deleted successfully");
    }
}