<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\TimePeriod;
use Illuminate\Http\Request;

class TimePeriodController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $timePeriods = TimePeriod::active()
            ->ordered()
            ->paginate($limit);

        return apiResponse(200, "Time periods retrieved successfully", $timePeriods);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:20',
            'slug' => 'required|string|max:20|unique:time_periods,slug',
            'duration_months' => 'required|integer|min:1',
            'discount_percent' => 'integer|min:0|max:100',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $timePeriod = TimePeriod::create($validated);

        return apiResponse(200, "Time period created successfully", $timePeriod);
    }

    /**
     * Display the specified resource.
     */
    public function show(TimePeriod $timePeriod)
    {
        return apiResponse(200, "Time period retrieved successfully", $timePeriod);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, TimePeriod $timePeriod)
    {
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:20',
            'slug' => 'sometimes|required|string|max:20|unique:time_periods,slug,' . $timePeriod->id,
            'duration_months' => 'sometimes|required|integer|min:1',
            'discount_percent' => 'integer|min:0|max:100',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ]);

        $timePeriod->update($validated);

        return apiResponse(200, "Time period updated successfully", $timePeriod);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(TimePeriod $timePeriod)
    {
        $timePeriod->delete();

        return apiResponse(200, "Time period deleted successfully");
    }
}
