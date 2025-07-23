<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HomeDesignRequest;
use App\Http\Resources\HomeDesignResource;
use App\Models\Tenant\HomeDesign;
use Illuminate\Http\Request;

class HomeDeisgnController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $homeDesigns = HomeDesign::paginate($limit);

        $homeDesigns = HomeDesignResource::collection($homeDesigns);

        return apiResponse(200, "Home Design retrived successfully", $homeDesigns);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(HomeDesignRequest $request)
    {
        $homeDesign = HomeDesign::createFromRequest($request);

        $homeDesign = new HomeDesignResource($homeDesign);

        return apiResponse(200, "Home Design saved successfully", $homeDesign);
    }

    /**
     * Display the specified resource.
     */
    public function show(HomeDesign $homeDesign)
    {
        $homeDesign = new HomeDesignResource($homeDesign);

        return apiResponse(200, "Home Design retrived successfully", $homeDesign);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(HomeDesignRequest $request, HomeDesign $homeDesign)
    {
        $homeDesign->updateFromRequest($request);

        $homeDesign = new HomeDesignResource($homeDesign);

        return apiResponse(200, "Home Design updated successfully", $homeDesign);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(HomeDesign $homeDesign)
    {
        $homeDesign->delete();

        return apiResponse(200, "Home Design deleted successfully");
    }
}
