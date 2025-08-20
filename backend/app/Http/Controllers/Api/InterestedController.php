<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\InterestedRequest;
use App\Http\Resources\InterestedResource;
use App\Models\Tenant\Interested;
use Illuminate\Http\Request;

class InterestedController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $interested = Interested::applyFilters($request->all())
            ->paginateData($limit);

        $interested = InterestedResource::collection($interested);

        return apiResponse(200, "Interested options retrieved successfully", $interested);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(InterestedRequest $request)
    {
        $interested = Interested::createFromRequest($request);

        $interested = new InterestedResource($interested);

        return apiResponse(200, "Interested option saved successfully", $interested);
    }

    /**
     * Display the specified resource.
     */
    public function show(Interested $interested)
    {
        $interested = new InterestedResource($interested);

        return apiResponse(200, "Interested option retrieved successfully", $interested);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(InterestedRequest $request, Interested $interested)
    {
        $interested->updateFromRequest($request);

        $interested = new InterestedResource($interested);

        return apiResponse(200, "Interested option updated successfully", $interested);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Interested $interested)
    {
        $interested->delete();

        return apiResponse(200, "Interested option deleted successfully");
    }
}