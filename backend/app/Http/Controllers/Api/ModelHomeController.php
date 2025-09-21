<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ModelHomeRequest;
use App\Http\Resources\ModelHomeResource;
use App\Models\Tenant\ModelHome;
use Illuminate\Http\Request;
use App\Models\Tenant\GalleryCategory;
use App\Http\Requests\ModelhomesFileRequest;

class ModelHomeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $modelHomes = ModelHome::paginate($limit);

        $modelHomes = ModelHomeResource::collection($modelHomes);

        $gallery_categories = GalleryCategory::getModelHomeCategories();

        $status = [
            'open'              => 'Open',
            'under_construction'=> 'Under Construction',
            'closed'            => 'Closed',
            'coming_soon'       => 'Coming Soon',
        ];

        return apiResponse( 200, "Model Homes retrieved successfully", compact('modelHomes', 'status', 'gallery_categories'));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(ModelHomeRequest $request)
    {
        $modelHome = ModelHome::createFromRequest($request);

        $modelHome = new ModelHomeResource($modelHome);

        return apiResponse(200, "Model Home saved successfully", $modelHome);
    }

    /**
     * Display the specified resource.
     */
    public function show(ModelHome $modelHome)
    {
        $modelHome = new ModelHomeResource($modelHome);

        return apiResponse(200, "Model Home retrived successfully", $modelHome);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(ModelHomeRequest $request, ModelHome $modelHome)
    {
        $modelHome->updateFromRequest($request);

        $modelHome = new ModelHomeResource($modelHome);

        return apiResponse(200, "Model Home updated successfully", $modelHome);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(ModelHome $modelHome)
    {
        $modelHome->delete();

        return apiResponse(200, "Model Home deleted successfully");
    }
    
    // public function updateMotelHomeFiles(ModelhomesFileRequest $request, ModelHome $modelHome)
    // {
    //     $collection = $request->collection_type;

    //     if (!$modelHome->exists) {
    //         $modelHome->save();
    //     }

    //     $modelHome->clearMediaCollection($collection);

    //     if ($request->type === 'Update' && $request->hasFile($collection)) {
    //         $modelHome->addMediaFromRequest($collection)->toMediaCollection($collection);
    //     }

    //     return apiResponse(200, "File updated successfully", new ModelHomeResource($modelHome));
    // }

    public function updateMotelHomeFiles(ModelhomesFileRequest $request, ModelHome $modelHome)
    {
        $collection = $request->collection_type;
        $modelHome->clearMediaCollection($collection);

        if ($request->type === 'Update' && $request->hasFile($collection)) {
            $modelHome->addMediaFromRequest($collection)->toMediaCollection($collection);
        }

        return apiResponse(200, "File updated successfully", new ModelHomeResource($modelHome));
    }
}
