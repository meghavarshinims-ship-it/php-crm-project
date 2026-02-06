<?php

namespace App\Http\Controllers\Api\Pricing;

use App\Http\Controllers\Controller;
use App\Models\Pricing\Plan;
use App\Models\Pricing\TimePeriod;
use App\Models\Pricing\FeatureSection;
use Illuminate\Http\Request;

class PricingController extends Controller
{
    /**
     * Get complete pricing information
     * Returns all active plans with their prices, features, and time periods
     * 
     * @return \Illuminate\Http\JsonResponse
     */
    public function index()
    {
        // Get all active time periods
        $timePeriods = TimePeriod::active()
            ->ordered()
            ->get(['id', 'name', 'slug', 'duration_months', 'discount_percent']);

        // Get all active plans with relationships
        $plans = Plan::with([
            'prices' => function ($query) {
                $query->with('timePeriod:id,name,slug,duration_months,discount_percent');
            },
            'planFeatures' => function ($query) {
                $query->with([
                    'feature' => function ($q) {
                        $q->with('featureSection:id,name,sort_order')
                            ->select('id', 'feature_section_id', 'name', 'sort_order');
                    }
                ]);
            }
        ])
            ->active()
            ->ordered()
            ->get();

        // Get feature sections for organizing features
        $featureSections = FeatureSection::with(['features' => function ($query) {
            $query->active()->ordered();
        }])
            ->active()
            ->ordered()
            ->get();

        // Transform the data for frontend consumption
        $transformedPlans = $plans->map(function ($plan) {
            return [
                'id' => $plan->id,
                'name' => $plan->name,
                'description' => $plan->description,
                'is_popular' => $plan->is_popular,
                'cta_text' => $plan->cta_text,
                'sort_order' => $plan->sort_order,
                'prices' => $plan->prices->map(function ($price) {
                    return [
                        'id' => $price->id,
                        'price' => (float) $price->price,
                        'currency' => $price->currency,
                        'time_period' => [
                            'id' => $price->timePeriod->id,
                            'name' => $price->timePeriod->name,
                            'slug' => $price->timePeriod->slug,
                            'duration_months' => $price->timePeriod->duration_months,
                            'discount_percent' => $price->timePeriod->discount_percent,
                        ],
                    ];
                }),
                'features' => $plan->planFeatures->map(function ($planFeature) {
                    return [
                        'section' => $planFeature->feature->featureSection->name,
                        'items' => collect([$planFeature->feature])->map(function ($feature) use ($planFeature) {
                            return [
                                'id' => $feature->id,
                                'name' => $feature->name,
                                'value' => $planFeature->value,
                            ];
                        })->values()
                    ];
                })->groupBy('section')->map(function ($items, $section) {
                    return [
                        'section' => $section,
                        'items' => $items->pluck('items')->collapse()->unique('id')->values(),
                    ];
                })->values(),
            ];
        });

        return apiResponse(200, "Pricing information retrieved successfully", [
            'plans' => $transformedPlans
        ]);
    }
    public function planPrice()
    {
        $monthlyPeriod = TimePeriod::active()
            ->firstOrFail();
        $plans = Plan::with([
            'prices' => function ($query) use ($monthlyPeriod) {
                $query->where('time_period_id', $monthlyPeriod->id);
            },
            'planFeatures.feature.featureSection'
        ])
            ->active()
            ->ordered()
            ->get();
        $transformedPlans = $plans->map(function ($plan) use ($monthlyPeriod) {

            $price = $plan->prices->first();

            return [
                'id'          => $plan->id,
                'name'        => $plan->name,
                'description' => $plan->description,
                'is_popular'  => $plan->is_popular,
                'cta_text'    => $plan->cta_text,
                'sort_order'  => $plan->sort_order,
                'plan_price_id' => $price ? $price->id : null,
                'price' => $price ? (float) $price->price : null,
                'currency' => $price?->currency,
                'features' => $plan->planFeatures
                    ->groupBy(fn($pf) => $pf->feature->featureSection->name)
                    ->map(function ($items, $section) {
                        $firstItem = $items->first();
                        return [
                            'section_id' => $firstItem->feature->featureSection->id,
                            'section' => $section,
                            'items' => $items->map(function ($pf) {
                                return [
                                    'id'    => $pf->feature->id,
                                    'plan_feature_id' => $pf->id,
                                    'name'  => $pf->feature->name,
                                    'value' => $pf->value,
                                ];
                            })->values()
                        ];
                    })
                    ->values(),
            ];
        });
        return apiResponse(200, 'Monthly pricing retrieved successfully', [
            'time_period' => [
                'id' => $monthlyPeriod->id,
                'name' => $monthlyPeriod->name,
                'slug' => $monthlyPeriod->slug,
                'duration_months' => $monthlyPeriod->duration_months,
                'plans' => $transformedPlans
            ],
        ]);
    }


    /**
     * Get pricing for a specific plan
     * 
     * @param int $planId
     * @return \Illuminate\Http\JsonResponse
     */
    public function show($planId)
    {
        $plan = Plan::with([
            'prices.timePeriod',
            'planFeatures.feature.featureSection'
        ])
            ->active()
            ->findOrFail($planId);

        return apiResponse(200, "Plan pricing retrieved successfully", $plan);
    }

    /**
     * Calculate price for a specific plan and time period
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function calculatePrice(Request $request)
    {
        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'time_period_id' => 'required|exists:time_periods,id',
            'quantity' => 'nullable|integer|min:1',
        ]);

        $plan = Plan::with(['prices' => function ($query) use ($validated) {
            $query->where('time_period_id', $validated['time_period_id'])
                ->with('timePeriod');
        }])->findOrFail($validated['plan_id']);

        $planPrice = $plan->prices->first();

        if (!$planPrice) {
            return apiResponse(404, "Price not found for this plan and time period");
        }

        $quantity = $validated['quantity'] ?? 1;
        $basePrice = (float) $planPrice->price;
        $discount = $planPrice->timePeriod->discount_percent;

        // Calculate prices
        $subtotal = $basePrice * $quantity;
        $discountAmount = ($subtotal * $discount) / 100;
        $total = $subtotal - $discountAmount;

        return apiResponse(200, "Price calculated successfully", [
            'plan' => [
                'id' => $plan->id,
                'name' => $plan->name,
            ],
            'time_period' => [
                'id' => $planPrice->timePeriod->id,
                'name' => $planPrice->timePeriod->name,
                'duration_months' => $planPrice->timePeriod->duration_months,
                'discount_percent' => $discount,
            ],
            'pricing' => [
                'base_price' => $basePrice,
                'quantity' => $quantity,
                'currency' => $planPrice->currency,
                'subtotal' => $subtotal,
                'discount_amount' => $discountAmount,
                'total' => $total,
            ],
        ]);
    }
}
