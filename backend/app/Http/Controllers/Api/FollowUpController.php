<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\FollowUpRequest;
use App\Http\Resources\FollowUpResource;
use App\Models\Tenant\FollowUp;
use Illuminate\Http\Request;

class FollowUpController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $followUps = FollowUp::applyFilters($request->all())
            ->paginateData($limit);

        $followUps = FollowUpResource::collection($followUps);

        return apiResponse(200, "Follow Up options retrieved successfully", $followUps);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(FollowUpRequest $request)
    {
        $followUp = FollowUp::createFromRequest($request);

        $followUp = new FollowUpResource($followUp);

        return apiResponse(200, "Follow Up option saved successfully", $followUp);
    }

    /**
     * Display the specified resource.
     */
    public function show(FollowUp $followUp)
    {
        $followUp = new FollowUpResource($followUp);

        return apiResponse(200, "Follow Up option retrieved successfully", $followUp);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(FollowUpRequest $request, FollowUp $followUp)
    {
        $followUp->updateFromRequest($request);

        $followUp = new FollowUpResource($followUp);

        return apiResponse(200, "Follow Up option updated successfully", $followUp);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(FollowUp $followUp)
    {
        $followUp->delete();

        return apiResponse(200, "Follow Up option deleted successfully");
    }
}
