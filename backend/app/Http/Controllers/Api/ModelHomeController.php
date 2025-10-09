<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ModelHomeRequest;
use App\Http\Resources\ModelHomeResource;
use App\Models\Tenant\ModelHome;
use Illuminate\Http\Request;
use App\Http\Requests\ModelhomesFileRequest;

class ModelHomeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
  public function index(Request $request)
{
            // 1. Get pagination limit
            $limit = $request->get('limit', config('crm.limit'));

            // 2. Only keep relevant filter keys
            $filters = $request->only(['search', 'community_id', 'design_id', 'status']);

            // 3. Build query and apply filters
            $modelHomesQuery = ModelHome::query();

        $modelHomesQuery->when(isset($filters['status']) && $filters['status'] !== '' && isset($filters['status']), function ($q) use ($filters) {
            $q->where('status', (int) $filters['status']);
        });


            if (!empty($filters['search'])) {
                $modelHomesQuery->where('name', 'like', "%{$filters['search']}%");
            }

            if (!empty($filters['community_id'])) {
                $modelHomesQuery->where('community_id', (int)$filters['community_id']);
            }

            if (!empty($filters['design_id'])) {
                $modelHomesQuery->where('design_id', (int)$filters['design_id']);
            }


            $modelHomes = $modelHomesQuery
        
                ->orderBy('id', 'desc');

            $modelHomesQuery->orderBy('id', 'desc');

        if ($limit === 'all') {
            $modelHomes = $modelHomesQuery->get();
        } else {
            $modelHomes = $modelHomesQuery->paginate($limit);
        }

    // 5. Wrap in resource collection
    $modelHomes = ModelHomeResource::collection($modelHomes);

    // 6. Return response
    return apiResponse(200, "Model Homes retrieved successfully", $modelHomes);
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
