<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LeadSourceRequest;
use App\Http\Resources\LeadSourceResource;
use App\Models\Tenant\LeadSource;
use Illuminate\Http\Request;

class LeadSourceController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $lang = $request->get('lang', 'en');

            $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
            $leadSources = LeadSource::query()
                ->applyFilters($request->all())
                ->paginateData($limit);

            $resources = LeadSourceResource::collection($leadSources);

            return apiResponse(200, "Lead sources retrieved successfully", $resources);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch lead sources: " . $e->getMessage());
        }
    }
    public function list(Request $request)
    {
        try {
            $limit = $request->get('limit', config('crm.limit'));

            // Force dropdown & translation flags
            $request->merge([
                'translation' => true,
                'type'        => 'dropdown',
                'lang'        => $request->get('lang', 'en'),
            ]);

            $leadSources = LeadSource::query()
                ->select('id', 'name')
                ->applyFilters($request->all())
                ->paginateData($limit);

            return apiResponse(
                200,
                'Lead sources retrieved successfully',
                LeadSourceResource::collection($leadSources)
            );
        } catch (\Throwable $e) {
            return apiResponse(
                500,
                'Failed to fetch lead sources',
                ['error' => $e->getMessage()]
            );
        }
    }


    /**
     * Store a newly created resource in storage.
     */
    public function store(LeadSourceRequest $request)
    {
        try {
            $leadSource = LeadSource::createFromRequest($request);

            return apiResponse(200, "Lead source saved successfully", new LeadSourceResource($leadSource));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to save lead source: " . $e->getMessage());
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(LeadSource $leadSource)
    {
        try {
            return apiResponse(200, "Lead source retrieved successfully", new LeadSourceResource($leadSource));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve lead source: " . $e->getMessage());
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(LeadSourceRequest $request, LeadSource $leadSource)
    {
        try {
            $leadSource->updateFromRequest($request);
            return apiResponse(200, "Lead source updated successfully", new LeadSourceResource($leadSource));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update lead source: " . $e->getMessage());
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(LeadSource $leadSource)
    {
        try {
            $leadSource->delete();

            return apiResponse(200, "Lead source deleted successfully");
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to delete lead source: " . $e->getMessage());
        }
    }



    /**
     * Toggle status (active/inactive).
     */
    public function toggleStatus($id)
    {
        try {
            $leadSource = LeadSource::findOrFail($id);
            $leadSource->status = $leadSource->status === 'active' ? 'inactive' : 'active';
            $leadSource->save();

            return apiResponse(200, "Lead source status updated to {$leadSource->status}", new LeadSourceResource($leadSource));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update lead source status: " . $e->getMessage());
        }
    }
}
