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
        $request->merge([
            'translation' => true,
            'lang' => $request->get('lang', 'en'),
        ]);
        $homeDesigns = HomeDesign::with(['status', 'homeDesignStory', 'communities','homeDesignSeries'])
            ->orderBy('name', 'asc')
            ->applyFilters($request->all())
            ->paginateData($limit);

        $homeDesigns = HomeDesignResource::collection($homeDesigns);

        return apiResponse(200, "Home designs retrieved successfully", $homeDesigns);
    }


    /**
     * Store a newly created resource in storage.
     */
    public function store(HomeDesignRequest $request)
    {
        $homeDesign = HomeDesign::createFromRequest($request);
        $homeDesign = new HomeDesignResource($homeDesign);

        return apiResponse(200, "Home design saved successfully", $homeDesign);
    }


    /**
     * Display the specified resource.
     */
    public function show($id)
    {
        // Load home design with all necessary relations
        $homeDesign = HomeDesign::with(['status', 'homeDesignStory', 'communities','homeDesignSeries'])
            ->findOrFail($id);

        return apiResponse(200, "Home design retrieved successfully", new HomeDesignResource($homeDesign));
    }


    /**
     * Update the specified resource in storage.
     */
    public function update(HomeDesignRequest $request, HomeDesign $homeDesign)
    {
        $homeDesign = $homeDesign->updateFromRequest($request);
        $homeDesign = new HomeDesignResource($homeDesign);

        return apiResponse(200, "Home design updated successfully", $homeDesign);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(HomeDesign $homeDesign)
    {
        $homeDesign->delete();
        return apiResponse(200, "Home design deleted successfully");
    }
    public function getHomeDesigns(Request $request)
    {
        $homeDesigns = HomeDesign::select('id', 'name', 'number_of_bedrooms', 'number_of_bathrooms', 'garage_capacity', 'home_design_story_id', 'square_footage')->get();

        return apiResponse(200, "Home Designs retrieved successfully", $homeDesigns);
    }
}
