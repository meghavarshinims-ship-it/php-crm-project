<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\RegionRequest;
use App\Http\Resources\RegionResource;
use App\Models\Tenant\Region;
use Illuminate\Http\Request;

class RegionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

      

        $regionsQuery = Region::query();

if ($limit === 'all') {
    $regions = $regionsQuery->get();
    $data = RegionResource::collection($regions);
    return apiResponse(200, "Regions retrieved successfully", [$data]);
} else {
    $regions = $regionsQuery->paginate($limit);
    $data = RegionResource::collection($regions->items());
    return apiResponse(200, "Regions retrieved successfully", [
        'data' => $data,
        'current_page' => $regions->currentPage(),
        'last_page' => $regions->lastPage(),
        'per_page' => $regions->perPage(),
        'total' => $regions->total(),
    ]);
}


        return apiResponse(200, "Regions retrived successfully", $regions);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(RegionRequest $request)
    {
        $region = Region::createFromRequest($request);

        $region = new RegionResource($region);

        return apiResponse(200, "Region saved successfully", $region);
    }

    /**
     * Display the specified resource.
     */
    public function show(Region $region)
    {
        $region = new RegionResource($region);

        return apiResponse(200, "Region retrived successfully", $region);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(RegionRequest $request, Region $region)
    {
        $region->updateFromRequest($request);

        $region = new RegionResource($region);

        return apiResponse(200, "Region updated successfully", $region);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Region $region)
    {
        $region->delete();

        return apiResponse(200, "Region deleted successfully");
    }
}
