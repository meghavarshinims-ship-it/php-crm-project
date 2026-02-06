<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\PlanFeature;
use Illuminate\Http\Request;

class PlanFeatureController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $planFeatures = PlanFeature::with(['plan', 'feature.featureSection'])
            ->paginate($limit);

        return apiResponse(200, "Plan features retrieved successfully", $planFeatures);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'feature_id' => 'required|exists:features,id',
            'value' => 'nullable|string|max:100',
        ]);

        $planFeature = PlanFeature::create($validated);
        $planFeature->load(['plan', 'feature.featureSection']);

        return apiResponse(200, "Plan feature created successfully", $planFeature);
    }

    /**
     * Display the specified resource.
     */
    public function show(PlanFeature $planFeature)
    {
        $planFeature->load(['plan', 'feature.featureSection']);

        return apiResponse(200, "Plan feature retrieved successfully", $planFeature);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, PlanFeature $planFeature)
    {
        $validated = $request->validate([
            'plan_id' => 'sometimes|required|exists:plans,id',
            'feature_id' => 'sometimes|required|exists:features,id',
            'value' => 'nullable|string|max:100',
        ]);

        $planFeature->update($validated);
        $planFeature->load(['plan', 'feature.featureSection']);

        return apiResponse(200, "Plan feature updated successfully", $planFeature);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(PlanFeature $planFeature)
    {
        $planFeature->delete();

        return apiResponse(200, "Plan feature deleted successfully");
    }
}
