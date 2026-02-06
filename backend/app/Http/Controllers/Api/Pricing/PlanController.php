<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\Plan;
use Illuminate\Http\Request;

class PlanController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $plans = Plan::with(['prices.timePeriod', 'planFeatures.feature.featureSection'])
            ->active()
            ->ordered()
            ->paginate($limit);

        return apiResponse(200, "Plans retrieved successfully", $plans);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:50',
            'description' => 'nullable|string|max:255',
            'is_popular' => 'boolean',
            'cta_text' => 'nullable|string|max:50',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $plan = Plan::create($validated);

        return apiResponse(200, "Plan created successfully", $plan);
    }

    /**
     * Display the specified resource.
     */
    public function show(Plan $plan)
    {
        $plan->load(['prices.timePeriod', 'planFeatures.feature.featureSection']);

        return apiResponse(200, "Plan retrieved successfully", $plan);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Plan $plan)
    {
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:50',
            'description' => 'nullable|string|max:255',
            'is_popular' => 'boolean',
            'cta_text' => 'nullable|string|max:50',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $plan->update($validated);

        return apiResponse(200, "Plan updated successfully", $plan);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Plan $plan)
    {
        $plan->delete();

        return apiResponse(200, "Plan deleted successfully");
    }
}
