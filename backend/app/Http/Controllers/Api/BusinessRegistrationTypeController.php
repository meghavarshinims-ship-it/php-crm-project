<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BusinessRegistrationTypeRequest;
use App\Http\Resources\BusinessRegistrationTypeResource;
use App\Models\BusinessRegistrationType;
use Illuminate\Http\Request;

class BusinessRegistrationTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $businessRegistrationTypes = BusinessRegistrationType::paginate($limit);

        $businessRegistrationTypes = BusinessRegistrationTypeResource::collection($businessRegistrationTypes);

        return apiResponse(200, "Business Registration Types retrived successfully", $businessRegistrationTypes);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(BusinessRegistrationTypeRequest $request)
    {
        $businessRegistrationType = BusinessRegistrationType::createFromRequest($request);

        $businessRegistrationType = new BusinessRegistrationTypeResource($businessRegistrationType);

        return apiResponse(200, "Business Registration Type saved successfully", $businessRegistrationType);
    }

    /**
     * Display the specified resource.
     */
    public function show(BusinessRegistrationType $businessRegistrationType)
    {
        $businessRegistrationType = new BusinessRegistrationTypeResource($businessRegistrationType);

        return apiResponse(200, "Business Registration Type retrived successfully", $businessRegistrationType);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(BusinessRegistrationTypeRequest $request, BusinessRegistrationType $businessRegistrationType)
    {
        $businessRegistrationType->updateFromRequest($request);

        $businessRegistrationType = new BusinessRegistrationTypeResource($businessRegistrationType);

        return apiResponse(200, "Business Registration Type updated successfully", $businessRegistrationType);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(BusinessRegistrationType $businessRegistrationType)
    {
        $businessRegistrationType->delete();

        return apiResponse(200, "Business Registration Type deleted successfully");
    }
}
