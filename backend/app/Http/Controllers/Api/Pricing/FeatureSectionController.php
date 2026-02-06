<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\FeatureSection;
use Illuminate\Http\Request;

class FeatureSectionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $featureSections = FeatureSection::with('features')
            ->active()
            ->ordered()
            ->paginate($limit);

        return apiResponse(200, "Feature sections retrieved successfully", $featureSections);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $featureSection = FeatureSection::create($validated);

        return apiResponse(200, "Feature section created successfully", $featureSection);
    }

    /**
     * Display the specified resource.
     */
    public function show(FeatureSection $featureSection)
    {
        $featureSection->load('features');

        return apiResponse(200, "Feature section retrieved successfully", $featureSection);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, FeatureSection $featureSection)
    {
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $featureSection->update($validated);

        return apiResponse(200, "Feature section updated successfully", $featureSection);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(FeatureSection $featureSection)
    {
        $featureSection->delete();

        return apiResponse(200, "Feature section deleted successfully");
    }
}
