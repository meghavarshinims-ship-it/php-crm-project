<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IndustryRequest;
use App\Http\Resources\IndustryResource;
use App\Models\Tenant\Industry;
use Illuminate\Http\Request;

class IndustryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $limit = "all";

        $industries = Industry::applyFilters($request->all())
            ->paginateData($limit);

        $industries = IndustryResource::collection($industries);

        return apiResponse(200, "Industries retrieved successfully", $industries);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(IndustryRequest $request)
    {
        $industry = Industry::createFromRequest($request);

        $industry = new IndustryResource($industry);

        return apiResponse(200, "Industry saved successfully", $industry);
    }

    /**
     * Display the specified resource.
     */
    public function show(Industry $industry)
    {
        $industry = new IndustryResource($industry);

        return apiResponse(200, "Industry retrieved successfully", $industry);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(IndustryRequest $request, Industry $industry)
    {
        $industry->updateFromRequest($request);

        $industry = new IndustryResource($industry);

        return apiResponse(200, "Industry updated successfully", $industry);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Industry $industry)
    {
        $industry->delete();

        return apiResponse(200, "Industry deleted successfully");
    }
}