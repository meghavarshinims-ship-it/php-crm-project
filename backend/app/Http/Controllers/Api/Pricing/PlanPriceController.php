<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\PlanPrice;
use Illuminate\Http\Request;

class PlanPriceController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $planPrices = PlanPrice::with(['plan', 'timePeriod'])
            ->paginate($limit);

        return apiResponse(200, "Plan prices retrieved successfully", $planPrices);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'time_period_id' => 'required|exists:time_periods,id',
            'price' => 'required|numeric|min:0',
            'currency' => 'nullable|string|max:10',
        ]);

        $planPrice = PlanPrice::create($validated);
        $planPrice->load(['plan', 'timePeriod']);

        return apiResponse(200, "Plan price created successfully", $planPrice);
    }

    /**
     * Display the specified resource.
     */
    public function show(PlanPrice $planPrice)
    {
        $planPrice->load(['plan', 'timePeriod']);

        return apiResponse(200, "Plan price retrieved successfully", $planPrice);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, PlanPrice $planPrice)
    {
        $validated = $request->validate([
            'plan_id' => 'sometimes|required|exists:plans,id',
            'time_period_id' => 'sometimes|required|exists:time_periods,id',
            'price' => 'sometimes|required|numeric|min:0',
            'currency' => 'nullable|string|max:10',
        ]);

        $planPrice->update($validated);
        $planPrice->load(['plan', 'timePeriod']);

        return apiResponse(200, "Plan price updated successfully", $planPrice);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(PlanPrice $planPrice)
    {
        $planPrice->delete();

        return apiResponse(200, "Plan price deleted successfully");
    }
}
