<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\PlanPrice;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Validator;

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
        $validator = Validator::make($request->all(), [
            'plan_id' => ['required', 'exists:plans,id'],
            'time_period_id' => [
                'required',
                'exists:time_periods,id',
                Rule::unique('plan_prices')->where(function ($query) use ($request) {
                    return $query->where('plan_id', $request->plan_id);
                }),
            ],
            'price' => 'required|numeric|min:0',
            'currency' => 'nullable|string|max:10',
        ]);

        if ($validator->fails()) {
            return apiResponse(422, 'Validation error', $validator->errors());
        }

        $planPrice = PlanPrice::create($validator->validated());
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
        $validator = Validator::make($request->all(), [
            'plan_id' => ['sometimes', 'required', 'exists:plans,id'],

            'time_period_id' => [
                'sometimes',
                'required',
                'exists:time_periods,id',
                Rule::unique('plan_prices')
                    ->where(function ($query) use ($request, $planPrice) {
                        return $query->where(
                            'plan_id',
                            $request->plan_id ?? $planPrice->plan_id
                        );
                    })
                    ->ignore($planPrice->id),
            ],

            'price'    => ['sometimes', 'required', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
        ]);

        if ($validator->fails()) {
            return apiResponse(422, 'Validation error', $validator->errors());
        }

        $planPrice->update($validator->validated());
        $planPrice->load(['plan', 'timePeriod']);

        return apiResponse(200, 'Plan price updated successfully', $planPrice);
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
