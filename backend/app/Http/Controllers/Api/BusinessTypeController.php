<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BusinessTypeRequest;
use App\Http\Resources\BusinessTypeResource;
use App\Models\BusinessType;
use Illuminate\Http\Request;

class BusinessTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $businessTypes = BusinessType::paginate($limit);

        $businessTypes = BusinessTypeResource::collection($businessTypes);

        return apiResponse(200, "Business Types retrived successfully", $businessTypes);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(BusinessTypeRequest $request)
    {
        $businessType = BusinessType::createFromRequest($request);

        $businessType = new BusinessTypeResource($businessType);

        return apiResponse(200, "Business Type saved successfully", $businessType);
    }

    /**
     * Display the specified resource.
     */
    public function show(BusinessType $businessType)
    {
        $businessType = new BusinessTypeResource($businessType);

        return apiResponse(200, "Business Type retrived successfully", $businessType);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(BusinessTypeRequest $request, BusinessType $businessType)
    {
        $businessType->updateFromRequest($request);

        $businessType = new BusinessTypeResource($businessType);

        return apiResponse(200, "Business Type updated successfully", $businessType);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(BusinessType $businessType)
    {
        $businessType->delete();

        return apiResponse(200, "Business Type deleted successfully");
    }
}
