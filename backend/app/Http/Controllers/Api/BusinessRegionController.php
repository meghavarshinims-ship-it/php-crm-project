<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BusinesssRegionRequest;
use App\Http\Resources\BusinessRegionResource;
use App\Models\BusinessRegion;
use Illuminate\Http\Request;

class BusinessRegionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $businessRegions = BusinessRegion::paginate($limit);

        $businessRegions = BusinessRegionResource::collection($businessRegions);

        return apiResponse(200, "Business Regions retrived successfully", $businessRegions);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(BusinesssRegionRequest $request)
    {
        $businessRegion = BusinessRegion::createFromRequest($request);

        $businessRegion = new BusinessRegionResource($businessRegion);

        return apiResponse(200, "Business Region saved successfully", $businessRegion);
    }

    /**
     * Display the specified resource.
     */
    public function show(BusinessRegion $businessRegion)
    {
        $businessRegion = new BusinessRegionResource($businessRegion);

        return apiResponse(200, "Business Region retrived successfully", $businessRegion);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(BusinesssRegionRequest $request, BusinessRegion $businessRegion)
    {
        $businessRegion->updateFromRequest($request);

        $businessRegion = new BusinessRegionResource($businessRegion);

        return apiResponse(200, "Business Region updated successfully", $businessRegion);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(BusinessRegion $businessRegion)
    {
        $businessRegion->delete();

        return apiResponse(200, "Business Region deleted successfully");
    }
}
