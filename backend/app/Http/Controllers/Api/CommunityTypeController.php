<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CommunityTypeRequest;
use App\Http\Resources\CommunityTypeResource;
use App\Models\Tenant\CommunityType;
use Illuminate\Http\Request;

class CommunityTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $communityTypes = CommunityType::paginate($limit);

        $communityTypes = CommunityTypeResource::collection($communityTypes);

        return apiResponse(200, "Community Types retrived successfully", $communityTypes);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(CommunityTypeRequest $request)
    {
        $communityType = CommunityType::createFromRequest($request);

        $communityType = new CommunityTypeResource($communityType);

        return apiResponse(200, "Community Type saved successfully", $communityType);
    }

    /**
     * Display the specified resource.
     */
    public function show(CommunityType $communityType)
    {
        $communityType = new CommunityTypeResource($communityType);

        return apiResponse(200, "Community Type retrived successfully", $communityType);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(CommunityTypeRequest $request, CommunityType $communityType)
    {
        $communityType->updateFromRequest($request);

        $communityType = new CommunityTypeResource($communityType);

        return apiResponse(200, "Community Type updated successfully", $communityType);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(CommunityType $communityType)
    {
        $communityType->delete();

        return apiResponse(200, "Community Type deleted successfully");
    }
}
