<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\OpportunityStageRequest;
use App\Http\Resources\OpportunityStageResource;
use App\Models\Tenant\OpportunityStage;
use Illuminate\Http\Request;
use App\Http\Requests\ReorderOpportunityStagesRequest;

class OpportunityStageController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $roleSlug = $user?->role?->slug;
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
         $lang = $request->get('lang', 'en');
        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);

        $opportunityStages = OpportunityStage::with('pipline')
            ->withSum('opportunities', 'opportunity_value')
            ->withCount('opportunities')
            ->applyFilters($request->all())
            ->orderBy('order')
            ->paginateData($limit);
        //dd($opportunityStages);
        //dd($opportunityStages,'Stage');
        $opportunityStages = OpportunityStageResource::collection($opportunityStages);
        return apiResponse(200, "Stages retrived successfully", $opportunityStages);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(OpportunityStageRequest $request)
    {
        $opportunityStage = OpportunityStage::createFromRequest($request);

        $opportunityStage = new OpportunityStageResource($opportunityStage);

        return apiResponse(200, "Stage saved successfully", $opportunityStage);
    }

    /**
     * Display the specified resource.
     */
    public function show(OpportunityStage $opportunityStage)
    {
        $opportunityStage = new OpportunityStageResource($opportunityStage);
        return apiResponse(200, "Stage retrived successfully", $opportunityStage);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(OpportunityStageRequest $request, OpportunityStage $opportunityStage)
    {
        $opportunityStage->updateFromRequest($request);

        $opportunityStage = new OpportunityStageResource($opportunityStage);

        return apiResponse(200, "Stage updated successfully", $opportunityStage);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(OpportunityStage $opportunityStage)
    {
        $opportunityStage->delete();

        return apiResponse(200, "Stage deleted successfully");
    }

    public function reorderOpportunityStages(ReorderOpportunityStagesRequest $request)
    {
        foreach ($request->order as $item) {
            OpportunityStage::where('id', $item['id'])
                ->where('pipline_id', $request->pipline_id) // ensure safety
                ->update(['order' => $item['order']]);
        }

        return apiResponse(200, "Stages order updated successfully");
    }
}
