<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PiplineRequest;
use App\Http\Resources\PiplineResource;
use App\Models\Tenant\Pipline;
use App\Models\Tenant\Opportunity;
use Illuminate\Http\Request;

class PiplineController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $piplines = Pipline::applyFilters($request->all())
            ->paginateData($limit);

        $piplines = PiplineResource::collection($piplines);

        return apiResponse(200, "Piplines retrived successfully", $piplines);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(PiplineRequest $request)
    {
        $pipline = Pipline::createFromRequest($request);

        $pipline = new PiplineResource($pipline);

        return apiResponse(200, "Pipline saved successfully", $pipline);
    }

    /**
     * Display the specified resource.
     */
    public function show(Pipline $pipline)
    {
        $pipline = new PiplineResource($pipline);

        return apiResponse(200, "Pipline retrived successfully", $pipline);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(PiplineRequest $request, Pipline $pipline)
    {
        $pipline->updateFromRequest($request);

        $pipline = new PiplineResource($pipline);

        return apiResponse(200, "Pipline updated successfully", $pipline);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Pipline $pipline)
    {
        Opportunity::where('pipline_id', $pipline->id)->delete();
        $pipline->delete();

        return apiResponse(200, "Pipline deleted successfully");
    }
}
