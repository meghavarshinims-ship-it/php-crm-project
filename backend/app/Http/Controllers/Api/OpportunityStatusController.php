<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\OpportunityStatusRequest;
use App\Http\Resources\OpportunityStatusResource;
use App\Models\Tenant\OpportunityStatus;
use Illuminate\Http\Request;

class OpportunityStatusController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');
        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);

        $opportunityStatuses = OpportunityStatus::applyFilters($request->all())
            ->paginateData($limit);

        $opportunityStatuses = OpportunityStatusResource::collection($opportunityStatuses);

        return apiResponse(200, "Statuses retrived successfully", $opportunityStatuses);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(OpportunityStatusRequest $request)
    {
        $opportunityStatus = OpportunityStatus::createFromRequest($request);

        $opportunityStatus = new OpportunityStatusResource($opportunityStatus);

        return apiResponse(200, "Status saved successfully", $opportunityStatus);
    }

    /**
     * Display the specified resource.
     */
    public function show(OpportunityStatus $opportunityStatus)
    {
        $opportunityStatus = new OpportunityStatusResource($opportunityStatus);

        return apiResponse(200, "Status retrived successfully", $opportunityStatus);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(OpportunityStatusRequest $request, OpportunityStatus $opportunityStatus)
    {
        $opportunityStatus->updateFromRequest($request);

        $opportunityStatus = new OpportunityStatusResource($opportunityStatus);

        return apiResponse(200, "Status updated successfully", $opportunityStatus);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(OpportunityStatus $opportunityStatus)
    {
        $opportunityStatus->delete();

        return apiResponse(200, "Status deleted successfully");
    }
}
