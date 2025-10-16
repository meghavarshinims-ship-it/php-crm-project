<?php

namespace App\Services;

use App\Http\Resources\OpportunityResource;
use App\Models\Tenant\Opportunity;
use App\Constants\Role;
use App\Models\Tenant\OpportunityStage;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Str;
use App\Models\Tenant\Contact;

class OpportunityService
{
    /**
     * Fetch opportunities with filters, user and pagination
     */
    public function getOpportunities($filters = [], $user = null, $limit = null)
    {
         if ($filters instanceof Request) {
            $filters = $filters->all();
        }

        // Eager load opportunityStage to avoid N+1 query
        $query = Opportunity::with(['opportunityStage'])->where('record_status', 1);

        if (!empty($filters)) {
            $query->applyFilters($filters);
        }

        $opportunities = $query->paginateData($limit ?? config('crm.limit'));

        // Load all opportunity stages for reference if needed
        $stages = OpportunityStage::get();

        // Return collection with stages included in each opportunity
        return OpportunityResource::collection($opportunities);
    }


    public function getClosedRevenueStats()
    {
        $now = Carbon::now();

        // This month range
        $thisMonthStart = $now->copy()->startOfMonth();
        $thisMonthEnd   = $now->copy()->endOfMonth();

        // Last month range
        $lastMonthStart = $now->copy()->subMonth()->startOfMonth();
        $lastMonthEnd   = $now->copy()->subMonth()->endOfMonth();

        // Total closed revenue (all-time)
        $totalClosedRevenue = Opportunity::where('record_status',1  )->whereHas('opportunityStatus', function ($q) {
            $q->whereRaw('LOWER(status) = ?', ['won']);
        })->sum('opportunity_value');

        // This month closed revenue
        $thisMonthRevenue = Opportunity::where('record_status',1)->whereHas('opportunityStatus', function ($q) {
            $q->whereRaw('LOWER(status) = ?', ['won']);
        })
        ->whereBetween('created_at', [$thisMonthStart, $thisMonthEnd])
        ->sum('opportunity_value');

        // Last month closed revenue
        $lastMonthRevenue = Opportunity::where('record_status',1)->whereHas('opportunityStatus', function ($q) {
            $q->whereRaw('LOWER(status) = ?', ['won']);
        })
        ->whereBetween('created_at', [$lastMonthStart, $lastMonthEnd])
        ->sum('opportunity_value');

        // Comparison logic
        $pointsChange = $thisMonthRevenue - $lastMonthRevenue;

        $percentageChange = $lastMonthRevenue > 0
            ? (($thisMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100
            : ($thisMonthRevenue > 0 ? 100 : 0);

        $percentageChange = max(min($percentageChange, 100), -100);
        $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_closed_revenue'  => number_format($totalClosedRevenue),
            'this_month_revenue'    => number_format($thisMonthRevenue),
            'last_month_revenue'    =>   number_format($lastMonthRevenue),
            'points_change'         => round($pointsChange, 2),
            'percentage_change'     => round($percentageChange, 2),
            'trend'                 => $trend, 
        ];
    }

    public function getPiplenedRevenueStats()
    {
        $now = Carbon::now();

        // This month range
        $thisMonthStart = $now->copy()->startOfMonth();
        $thisMonthEnd   = $now->copy()->endOfMonth();

        // Last month range
        $lastMonthStart = $now->copy()->subMonth()->startOfMonth();
        $lastMonthEnd   = $now->copy()->subMonth()->endOfMonth();

        // Exclude statuses
        $excludedStatuses = ['abandon', 'lost'];

        // Total revenue (excluding abandoned/lost)
        $totalRevenue = Opportunity::where('record_status', 1)
            ->whereHas('opportunityStatus', function ($q) use ($excludedStatuses) {
                $q->whereNotIn(\DB::raw('LOWER(status)'), $excludedStatuses);
            })
            ->sum('opportunity_value');

        // This month revenue
        $thisMonthRevenue = Opportunity::where('record_status', 1)
            ->whereHas('opportunityStatus', function ($q) use ($excludedStatuses) {
                $q->whereNotIn(\DB::raw('LOWER(status)'), $excludedStatuses);
            })
            ->whereBetween('created_at', [$thisMonthStart, $thisMonthEnd])
            ->sum('opportunity_value');

        // Last month revenue
        $lastMonthRevenue = Opportunity::where('record_status', 1)
            ->whereHas('opportunityStatus', function ($q) use ($excludedStatuses) {
                $q->whereNotIn(\DB::raw('LOWER(status)'), $excludedStatuses);
            })
            ->whereBetween('created_at', [$lastMonthStart, $lastMonthEnd])
            ->sum('opportunity_value');

        // Comparison
        $pointsChange = $thisMonthRevenue - $lastMonthRevenue;

        $percentageChange = $lastMonthRevenue > 0
            ? (($thisMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100
            : ($thisMonthRevenue > 0 ? 100 : 0);

        $percentageChange = max(min($percentageChange, 100), -100);

        $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_revenue'       => number_format($totalRevenue),
            'this_month_revenue'  => number_format($thisMonthRevenue),
            'last_month_revenue'  => number_format($lastMonthRevenue),
            'points_change'       => round($pointsChange, 2),
            'percentage_change'   => round($percentageChange, 2),
            'trend'               => $trend, // increase / decrease / no change
        ];
    }

    

    public function getContactStats()
    {
        $now = Carbon::now();

        // This month
        $startOfMonth = $now->copy()->startOfMonth();
        $endOfMonth = $now->copy()->endOfMonth();

        $thisMonthCount = Contact::whereBetween('created_at', [$startOfMonth, $endOfMonth])
            ->count();

        // Last month
        $startOfLastMonth = $now->copy()->subMonth()->startOfMonth();
        $endOfLastMonth = $now->copy()->subMonth()->endOfMonth();

        $lastMonthCount = Contact::whereBetween('created_at', [$startOfLastMonth, $endOfLastMonth])
            ->count();

        // Percentage change
        if ($lastMonthCount == 0) {
            $percentageChange = $thisMonthCount > 0 ? 100 : 0;
        } else {
            $percentageChange = (($thisMonthCount - $lastMonthCount) / $lastMonthCount) * 100;
        }

        $percentageChange = max(min($percentageChange, 100), -100);

        return [
            'this_month_count'   => $thisMonthCount,
            'last_month_count'   => $lastMonthCount,
            'percentage_change'  => round($percentageChange, 2),
            'status'             => $thisMonthCount >= $lastMonthCount ? 'increase' : 'decrease',
        ];
    }

    public function getConversionStats()
    {
        $now = Carbon::now();

        // This month range
        $thisMonthStart = $now->copy()->startOfMonth();
        $thisMonthEnd   = $now->copy()->endOfMonth();

        // Last month range
        $lastMonthStart = $now->copy()->subMonth()->startOfMonth();
        $lastMonthEnd   = $now->copy()->subMonth()->endOfMonth();

        // 1. Total contacts
        $totalContacts = Contact::count();

        // 2. Total converted contacts (all-time)
        $totalConvertedContacts = Contact::whereHas('opportunities')->count();

        // 3. This month converted contacts
        $thisMonthConvertedContacts = Contact::whereHas('opportunities', function ($q) use ($thisMonthStart, $thisMonthEnd) {
            $q->whereBetween('created_at', [$thisMonthStart, $thisMonthEnd]);
        })->count();

        // 4. Last month converted contacts
        $lastMonthConvertedContacts = Contact::whereHas('opportunities', function ($q) use ($lastMonthStart, $lastMonthEnd) {
            $q->whereBetween('created_at', [$lastMonthStart, $lastMonthEnd]);
        })->count();

        // 5. Conversion rates
        $overallRate = $totalContacts
            ? ($totalConvertedContacts / $totalContacts) * 100
            : 0;

        $thisMonthRate = $totalContacts
            ? ($thisMonthConvertedContacts / $totalContacts) * 100
            : 0;

        $lastMonthRate = $totalContacts
            ? ($lastMonthConvertedContacts / $totalContacts) * 100
            : 0;

        // 6. Comparison
        $pointsChange = $thisMonthRate - $lastMonthRate;

        $percentageChange = $lastMonthRate
            ? (($thisMonthRate - $lastMonthRate) / $lastMonthRate) * 100
            : ($thisMonthRate > 0 ? 100 : 0);
        
        $percentageChange = max(min($percentageChange, 100), -100);

        $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_contacts'                   => $totalContacts,
            'total_converted_contacts'         => $totalConvertedContacts,
            'overall_conversion_rate'          => round($overallRate, 2),

            'this_month_converted_contacts'    => $thisMonthConvertedContacts,
            'this_month_conversion_rate'       => round($thisMonthRate, 2),

            'last_month_converted_contacts'    => $lastMonthConvertedContacts,
            'last_month_conversion_rate'       => round($lastMonthRate, 2),

            'percentage_points_change'         => round($pointsChange, 2),
            'percentage_change'                => round($percentageChange, 2),
            'trend'                            => $trend, // increase / decrease / no change
        ];
    }


    public function getRevenueChart(Request $request)
    {
        try {
            // Get date range from request, default to start of year till today
            $startDate = $request->get('start_date', Carbon::now()->startOfYear()->toDateString());
            $endDate = $request->get('end_date', Carbon::now()->toDateString());

            // Fetch opportunities within date range
            $opportunities = Opportunity::where('record_status',1)->whereDate('created_at', '>=', $startDate)
                ->whereDate('created_at', '<=', $endDate)
                ->whereNotNull('opportunity_value')
                ->get();

            // Group by month (short names e.g. Jan, Feb, Mar)
            $revenueByMonth = $opportunities->groupBy(function ($item) {
                return Carbon::parse($item->created_at)->format('M');
            })->map(function ($monthItems) {
                return $monthItems->sum(fn($item) => (float) $item->opportunity_value);
            });

            // Build the final array with Jan, Feb, ...
            $months = collect(range(1, 12))->map(fn($m) => Carbon::create()->month($m)->format('M'));

            $chartData = collect([['month' => '', 'value' => null]]); // placeholder first element

            foreach ($months as $month) {
                $chartData->push([
                    'month' => $month,
                    'value' => $revenueByMonth->get($month, 0),
                ]);
            }

            return response()->json([
                'data' => $chartData,
                'total_revenue' => number_format($chartData->sum('value')),
                'start_date' => $startDate,
                'end_date' => $endDate,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Something went wrong while generating revenue chart.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    public function getSourceStats($request)
    {
        $query = Opportunity::with(['pipline', 'contact', 'opportunityStatus']);

        if ($request->filled('pipeline_id')) {
            $query->where('pipline_id', $request->pipeline_id);
        }

        $opportunities = $query->get();

        // Group by source
        $grouped = $opportunities->groupBy('opportunity_source');

        $data = $grouped->map(function ($items, $source) {
            $totalLeads = $items->count();
            $totalValue = $items->sum(fn($item) => (float) $item->opportunity_value);

            
            $statusCounts = $items->groupBy(fn($item) => strtolower($item->opportunityStatus->status ?? 'unknown'))
                ->map(fn($group) => $group->count())
                ->toArray();

            $winRate = $totalLeads > 0 ? (($statusCounts['won'] ?? 0) / $totalLeads) * 100 : 0;

            return array_merge([
                'source' => $source ?? 'Unknown',
                'total_leads' => $totalLeads,
                'total_value' => $totalValue,
                'win_rate' => round($winRate, 2),
            ], $statusCounts);
        })->values();

        return [
            'data' => $data,
            'total' => [
                'total_leads' => $opportunities->count(),
                'total_value' => $opportunities->sum(fn($item) => (float) $item->opportunity_value),
            ],
        ];
    }

    public function getPipelineRevenueStats($request)
    {
        $query = Opportunity::with(['pipline','opportunityStage'])->where('record_status',1);

        // Optional: filter by date range
        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }

        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        // Optional: filter by specific pipeline
        if ($request->filled('pipeline_id')) {
            $query->where('pipline_id', $request->pipeline_id);
        }

        $opportunities = $query->get();


        if ($request->filled('pipeline_id')) {



              $grouped = $opportunities->groupBy(fn($item) => $item->opportunityStage ? $item->opportunityStage->name : 'Unknown');
              
       
            $data = $grouped->map(function ($items, $pipelineName) {
            $totalLeads = $items->count();
            $totalRevenue = $items->sum(fn($item) => (float) $item->opportunity_value);

            return [
                'pipeline' => $pipelineName,
                'total_leads' => $totalLeads,
                'total_revenue' => $totalRevenue,
            ];
        })->values();

        // Overall totals
        $totals = [
            'total_leads' => $opportunities->count(),
            'total_revenue' => number_format($opportunities->sum(fn($item) => (float) $item->opportunity_value)),
        ];

        return [
            'data' => $data,
            'total' => $totals,
        ];

        



        } else {


        // Group by pipeline
        $grouped = $opportunities->groupBy(fn($item) => $item->pipline ? $item->pipline->name : 'Unknown');

        $data = $grouped->map(function ($items, $pipelineName) {
            $totalLeads = $items->count();
            $totalRevenue = $items->sum(fn($item) => (float) $item->opportunity_value);

            return [
                'pipeline' => $pipelineName,
                'total_leads' => $totalLeads,
                'total_revenue' => $totalRevenue,
            ];
        })->values();

        // Overall totals
        $totals = [
            'total_leads' => $opportunities->count(),
            'total_revenue' => number_format($opportunities->sum(fn($item) => (float) $item->opportunity_value)),
        ];

        return [
            'data' => $data,
            'total' => $totals,
        ];


      }
    }


}
