<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\Feature;
use Illuminate\Http\Request;

class FeatureController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $features = Feature::with('featureSection')
            ->active()
            ->ordered()
            ->paginate($limit);

        return apiResponse(200, "Features retrieved successfully", $features);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'feature_section_id' => 'required|exists:feature_sections,id',
            'name' => 'required|string|max:150',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $feature = Feature::create($validated);
        $feature->load('featureSection');

        return apiResponse(200, "Feature created successfully", $feature);
    }

    /**
     * Display the specified resource.
     */
    public function show(Feature $feature)
    {
        $feature->load('featureSection');

        return apiResponse(200, "Feature retrieved successfully", $feature);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Feature $feature)
    {
        $validated = $request->validate([
            'feature_section_id' => 'sometimes|required|exists:feature_sections,id',
            'name' => 'sometimes|required|string|max:150',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $feature->update($validated);
        $feature->load('featureSection');

        return apiResponse(200, "Feature updated successfully", $feature);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Feature $feature)
    {
        $feature->delete();

        return apiResponse(200, "Feature deleted successfully");
    }
}
