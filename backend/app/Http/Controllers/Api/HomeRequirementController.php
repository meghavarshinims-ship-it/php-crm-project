<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HomeRequirementRequest;
use App\Http\Resources\HomeRequirementResource;
use App\Models\Tenant\HomeRequirement;
use Illuminate\Http\Request;

class HomeRequirementController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $homeRequirements = HomeRequirement::applyFilters($request->all())
            ->paginate($limit);

        $homeRequirements = HomeRequirementResource::collection($homeRequirements);

        return apiResponse(200, "Home Requirements retrived successfully", $homeRequirements);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(HomeRequirementRequest $request)
    {
        $homeRequirement = HomeRequirement::createFromRequest($request);

        $homeRequirement = new HomeRequirementResource($homeRequirement);

        return apiResponse(200, "Home Requirement saved successfully", $homeRequirement);
    }

    /**
     * Display the specified resource.
     */
    public function show(HomeRequirement $homeRequirement)
    {
        $homeRequirement = new HomeRequirementResource($homeRequirement);

        return apiResponse(200, "Home Requirement retrived successfully", $homeRequirement);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(HomeRequirementRequest $request, HomeRequirement $homeRequirement)
    {
        $homeRequirement->updateFromRequest($request);

        $homeRequirement = new HomeRequirementResource($homeRequirement);

        return apiResponse(200, "Home Requirement updated successfully", $homeRequirement);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(HomeRequirement $homeRequirement)
    {
        $homeRequirement->delete();

        return apiResponse(200, "Home Requirement deleted successfully");
    }
}
