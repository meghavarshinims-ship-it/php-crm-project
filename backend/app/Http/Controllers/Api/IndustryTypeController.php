<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IndustryTypeRequest;
use App\Http\Resources\IndustryTypeResource;
use App\Models\Tenant\IndustryType;
use Illuminate\Http\Request;

class IndustryTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $industryTypes = IndustryType::applyFilters($request->all())
            ->paginateData($limit);

        $industryTypes = IndustryTypeResource::collection($industryTypes);

        return apiResponse(200, "Industry Types retrieved successfully", $industryTypes);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(IndustryTypeRequest $request)
    {
        $industryType = IndustryType::createFromRequest($request);

        $industryType = new IndustryTypeResource($industryType);

        return apiResponse(200, "Industry Type saved successfully", $industryType);
    }

    /**
     * Display the specified resource.
     */
    public function show(IndustryType $industryType)
    {
        $industryType = new IndustryTypeResource($industryType);

        return apiResponse(200, "Industry Type retrieved successfully", $industryType);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(IndustryTypeRequest $request, IndustryType $industryType)
    {
        $industryType->updateFromRequest($request);

        $industryType = new IndustryTypeResource($industryType);

        return apiResponse(200, "Industry Type updated successfully", $industryType);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(IndustryType $industryType)
    {
        $industryType->delete();

        return apiResponse(200, "Industry Type deleted successfully");
    }
}