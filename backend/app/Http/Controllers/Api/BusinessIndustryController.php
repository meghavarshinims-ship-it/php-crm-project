<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BusinessIndustryRequest;
use App\Http\Resources\BusinessIndustryResource;
use App\Models\BusinessIndustry;
use Illuminate\Http\Request;

class BusinessIndustryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $businessIndustries = BusinessIndustry::paginate($limit);

        $businessIndustries = BusinessIndustryResource::collection($businessIndustries);

        return apiResponse(200, "Business Industries retrived successfully", $businessIndustries);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(BusinessIndustryRequest $request)
    {
        $businessIndustry = BusinessIndustry::createFromRequest($request);

        $businessIndustry = new BusinessIndustryResource($businessIndustry);

        return apiResponse(200, "Business Type saved successfully", $businessIndustry);
    }

    /**
     * Display the specified resource.
     */
    public function show(BusinessIndustry $businessIndustry)
    {
        $businessIndustry = new BusinessIndustryResource($businessIndustry);

        return apiResponse(200, "Business Industry retrived successfully", $businessIndustry);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(BusinessIndustryRequest $request, BusinessIndustry $businessIndustry)
    {
        $businessIndustry->updateFromRequest($request);

        $businessIndustry = new BusinessIndustryResource($businessIndustry);

        return apiResponse(200, "Business Industry updated successfully", $businessIndustry);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(BusinessIndustry $businessIndustry)
    {
        $businessIndustry->delete();

        return apiResponse(200, "Business Industry deleted successfully");
    }
}
