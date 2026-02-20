<?php

namespace App\Services;

use App\Http\Resources\OpportunityResource;
use App\Models\Tenant\Opportunity;
use App\Constants\Role as RoleConstants;
use App\Models\Tenant\Role;
use App\Models\Tenant\OpportunityStage;
use Illuminate\Http\Request;
use Carbon\Carbon;
use App\Models\Tenant\Contact;
use App\Helpers\DynamicTranslator;
use Illuminate\Support\Facades\DB;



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

        $roleService = app(\App\Services\RoleService::class);
        $superAdminRole = $roleService->getRoleBySlug(RoleConstants::EMPLOYEEE_SUPER_ADMIN);
        $adminRole = $roleService->getRoleBySlug(RoleConstants::ADMINISTRATOR);

        $query = Opportunity::with(['opportunityStage'])
            ->where('record_status', 1);

        if (!empty($filters)) {
            $query->applyFilters($filters);
        }

        // Restrict data for non-admin users
        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            $query->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                    $followerQuery->where('employees.id', $user->id); // fully qualified
                });
            });
        }

        $opportunities = $query->paginateData($limit ?? config('crm.limit'));
        return OpportunityResource::collection($opportunities);
    }

    /**
     * Closed Revenue Stats
     */
    public function getClosedRevenueStats($user, $filter = 'monthly')
    {
        $now = Carbon::now();

        if ($filter === 'weekly') {
            $thisPeriodStart = $now->copy()->startOfWeek();
            $thisPeriodEnd   = $now->copy()->endOfWeek();
            $lastPeriodStart = $now->copy()->subWeek()->startOfWeek();
            $lastPeriodEnd   = $now->copy()->subWeek()->endOfWeek();
        } else {
            $thisPeriodStart = $now->copy()->startOfMonth();
            $thisPeriodEnd   = $now->copy()->endOfMonth();
            $lastPeriodStart = $now->copy()->subMonth()->startOfMonth();
            $lastPeriodEnd   = $now->copy()->subMonth()->endOfMonth();
        }

        $query = Opportunity::where('record_status', 1)
            ->whereHas('opportunityStatus', function ($q) {
                $q->whereRaw('LOWER(status) = ?', ['won']);
            });

        $this->applyUserFilter($query, $user);

        $totalClosedRevenue = (clone $query)->sum('opportunity_value');
        $thisMonthRevenue = (clone $query)->whereBetween('created_at', [$thisPeriodStart, $thisPeriodEnd])->sum('opportunity_value');
        $lastMonthRevenue = (clone $query)->whereBetween('created_at', [$lastPeriodStart, $lastPeriodEnd])->sum('opportunity_value');

        // $pointsChange = $thisMonthRevenue - $lastMonthRevenue;
        // $percentageChange = $lastMonthRevenue > 0
        //     ? (($thisMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100
        //     : ($thisMonthRevenue > 0 ? 100 : 0);

        // $percentageChange = max(min($percentageChange, 100), -100);
        // $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_closed_revenue'  => number_format($totalClosedRevenue),
            'this_month_revenue'    => number_format($thisMonthRevenue),
            'last_month_revenue'    => number_format($lastMonthRevenue),
            // 'points_change'         => round($pointsChange, 2),
            // 'percentage_change'     => round($percentageChange, 2),
            // 'trend'                 => $trend,
        ];
    }

    /**
     * Pipelined Revenue Stats
     */
    public function getPiplenedRevenueStats($user, $filter = 'monthly')
    {
    $roleService = app(\App\Services\RoleService::class);
            $superAdminRole = $roleService->getRoleBySlug(RoleConstants::EMPLOYEEE_SUPER_ADMIN);
            $adminRole = $roleService->getRoleBySlug(RoleConstants::ADMINISTRATOR);

        $now = Carbon::now();

        if ($filter === 'weekly') {
            $thisPeriodStart = $now->copy()->startOfWeek();
            $thisPeriodEnd   = $now->copy()->endOfWeek();
            $lastPeriodStart = $now->copy()->subWeek()->startOfWeek();
            $lastPeriodEnd   = $now->copy()->subWeek()->endOfWeek();
        } else {
            $thisPeriodStart = $now->copy()->startOfMonth();
            $thisPeriodEnd   = $now->copy()->endOfMonth();
            $lastPeriodStart = $now->copy()->subMonth()->startOfMonth();
            $lastPeriodEnd   = $now->copy()->subMonth()->endOfMonth();
        }

        // Exclude statuses
        $excludedStatuses = ['abandon', 'lost'];

        // Base query
        $query = Opportunity::where('record_status', 1)
            ->whereHas('opportunityStatus', function ($q) use ($excludedStatuses) {
                $q->whereNotIn(\DB::raw('LOWER(status)'), $excludedStatuses);
            });

        // Restrict access for non-admin users
        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            
            $query->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                    $followerQuery->where('employees.id', $user->id); // fully qualified
                });
            });
        }

        // Total revenue (excluding abandoned/lost)
        $totalRevenue = $query->sum('opportunity_value');

        // This month revenue
        $thisMonthRevenue = (clone $query)
            ->whereBetween('created_at', [$thisPeriodStart, $thisPeriodEnd])
            ->sum('opportunity_value');

        // Last month revenue
        $lastMonthRevenue = (clone $query)
            ->whereBetween('created_at', [$lastPeriodStart, $lastPeriodEnd])
            ->sum('opportunity_value');

        // Comparison
        // Comparison
        // $pointsChange = $thisMonthRevenue - $lastMonthRevenue;

        // $percentageChange = $lastMonthRevenue > 0
        //     ? (($thisMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100
        //     : ($thisMonthRevenue > 0 ? 100 : 0);

        // $percentageChange = max(min($percentageChange, 100), -100);

        // $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_revenue'       => number_format($totalRevenue),
            'this_month_revenue'  => number_format($thisMonthRevenue),
            'last_month_revenue'  => number_format($lastMonthRevenue),
            // 'points_change'       => round($pointsChange, 2),
            // 'percentage_change'   => round($percentageChange, 2),
            // 'trend'               => $trend, // increase / decrease / no change
        ];
    }

    /**
     * Contact Stats
     */
    public function getContactStats($user, $filter = 'monthly')
    {
        $now = Carbon::now();

        if ($filter === 'weekly') {
            $thisPeriodStart = $now->copy()->startOfWeek();
            $thisPeriodEnd   = $now->copy()->endOfWeek();
            $lastPeriodStart = $now->copy()->subWeek()->startOfWeek();
            $lastPeriodEnd   = $now->copy()->subWeek()->endOfWeek();
        } else {
            $thisPeriodStart = $now->copy()->startOfMonth();
            $thisPeriodEnd   = $now->copy()->endOfMonth();
            $lastPeriodStart = $now->copy()->subMonth()->startOfMonth();
            $lastPeriodEnd   = $now->copy()->subMonth()->endOfMonth();
        }

        $roleSlug = $user?->role?->slug;

        // Base query with role-based restriction
        $baseQuery = Contact::query();
        if (!in_array($roleSlug, ['super_admin', 'administrator'])) {
            $baseQuery->where('agent_id', $user->id);
        }

        // Counts
        $thisMonthCount = (clone $baseQuery)->whereBetween('created_at', [$thisPeriodStart, $thisPeriodEnd])->count();
        $lastMonthCount = (clone $baseQuery)->whereBetween('created_at', [$lastPeriodStart, $lastPeriodEnd])->count();

        // Percentage change
        // Percentage change
        // if ($lastMonthCount == 0) {
        //     $percentageChange = $thisMonthCount > 0 ? 100 : 0;
        // } else {
        //     $percentageChange = (($thisMonthCount - $lastMonthCount) / $lastMonthCount) * 100;
        // }

        // $percentageChange = max(min($percentageChange, 100), -100);

        return [
            'this_month_count'   => $thisMonthCount,
            'last_month_count'   => $lastMonthCount,
            // 'percentage_change'  => round($percentageChange, 2),
            // 'status'             => $thisMonthCount >= $lastMonthCount ? 'increase' : 'decrease',
        ];
    }

    /**
     * Conversion Stats
     */
    public function getConversionStats($user, $filter = 'monthly')
    {
        $roleService = app(\App\Services\RoleService::class);
        $superAdminRole = $roleService->getRoleBySlug(\App\Constants\Role::EMPLOYEEE_SUPER_ADMIN);
        $adminRole = $roleService->getRoleBySlug(\App\Constants\Role::ADMINISTRATOR);

        $now = Carbon::now();

        if ($filter === 'weekly') {
            $thisPeriodStart = $now->copy()->startOfWeek();
            $thisPeriodEnd   = $now->copy()->endOfWeek();
            $lastPeriodStart = $now->copy()->subWeek()->startOfWeek();
            $lastPeriodEnd   = $now->copy()->subWeek()->endOfWeek();
        } else {
            $thisPeriodStart = $now->copy()->startOfMonth();
            $thisPeriodEnd   = $now->copy()->endOfMonth();
            $lastPeriodStart = $now->copy()->subMonth()->startOfMonth();
            $lastPeriodEnd   = $now->copy()->subMonth()->endOfMonth();
        }

        // Base query for contacts
        $baseQuery = Contact::query();

        // Apply role-based restriction for non-admin users
        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            $baseQuery->where('agent_id', $user->id);
        }

        $totalContacts = $baseQuery->count();
        $totalConvertedContacts = (clone $baseQuery)->whereHas('opportunities')->count();

        $thisMonthConvertedContacts = (clone $baseQuery)->whereHas('opportunities', function ($q) use ($thisPeriodStart, $thisPeriodEnd) {
            $q->whereBetween('created_at', [$thisPeriodStart, $thisPeriodEnd]);
        })->count();

        $lastMonthConvertedContacts = (clone $baseQuery)->whereHas('opportunities', function ($q) use ($lastPeriodStart, $lastPeriodEnd) {
            $q->whereBetween('created_at', [$lastPeriodStart, $lastPeriodEnd]);
        })->count();

        $overallRate = $totalContacts ? ($totalConvertedContacts / $totalContacts) * 100 : 0;
        $thisMonthRate = $totalContacts ? ($thisMonthConvertedContacts / $totalContacts) * 100 : 0;
        $lastMonthRate = $totalContacts ? ($lastMonthConvertedContacts / $totalContacts) * 100 : 0;

        // $pointsChange = $thisMonthRate - $lastMonthRate;
        // $percentageChange = $lastMonthRate
        //     ? (($thisMonthRate - $lastMonthRate) / $lastMonthRate) * 100
        //     : ($thisMonthRate > 0 ? 100 : 0);
        
        // $percentageChange = max(min($percentageChange, 100), -100);

        // $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_contacts' => $totalContacts,
            'total_converted_contacts' => $totalConvertedContacts,
            'overall_conversion_rate' => round($overallRate, 2),
            'this_month_converted_contacts' => $thisMonthConvertedContacts,
            'this_month_conversion_rate' => round($thisMonthRate, 2),
            'last_month_converted_contacts' => $lastMonthConvertedContacts,
            'last_month_conversion_rate' => round($lastMonthRate, 2),
            // 'percentage_points_change' => round($pointsChange, 2),
            // 'percentage_change' => round($percentageChange, 2),
            // 'trend' => $trend,
        ];
    }

    /**
     * Revenue Chart
     */
    public function getRevenueChart(Request $request, $user)
    {
        try {
        
            $startDate = Carbon::parse(
                $request->get('start_date', Carbon::now()->startOfYear()->toDateString())
            )->startOfDay();

            $endDate = Carbon::parse(
                $request->get('end_date', Carbon::now()->toDateString())
            )->endOfDay();

            // Build aggregation query grouped by month
            $query = Opportunity::query()
                ->select([
                    \DB::raw('DATE_FORMAT(created_at, "%b") as month'),
                    \DB::raw('MONTH(created_at) as month_num'),
                    \DB::raw('SUM(CAST(opportunity_value AS DECIMAL(10,2))) as total_revenue'),
                ])
                ->where('record_status', 1)
                ->whereBetween('created_at', [$startDate, $endDate])
                ->whereNotNull('opportunity_value')
                ->groupBy(\DB::raw('DATE_FORMAT(created_at, "%b")'), \DB::raw('MONTH(created_at)'));

            $this->applyUserFilter($query, $user);

            // Get aggregated results
            $results = $query->get()->keyBy('month');

            // Generate all 12 months
            $months = collect(range(1, 12))->map(fn($m) => Carbon::create()->month($m)->format('M'));

            $chartData = $months->map(function($month, $index) use ($results) {
                $monthData = $results->get($month);
                return [
                    'month' => $month,
                    'value' => $monthData ? (float) $monthData->total_revenue : 0,
                ];
            });

            $currentDate = Carbon::now();
            $currentMonthNum = $currentDate->month;
            $currentYear = $currentDate->year;
            $queriedYear = $startDate->year;
    
            $chartData = $chartData->map(function ($item, $index) use ($currentMonthNum, $currentYear, $queriedYear) {
                $monthPosition = $index + 1; // 1 = Jan, 12 = Dec

                // Only stop line after current month if we are in the Current Year
                if ($queriedYear == $currentYear && $monthPosition > $currentMonthNum) {
                    $item['value'] = null; 
                }
                return $item;
            });

            return response()->json([
                'data' => $chartData,
                'total_revenue' => number_format($chartData->sum('value')),
                'start_date' => $startDate,
                'end_date' => $endDate,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error generating revenue chart.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
    public function getSourceStats($request, $user)
    {
         $lang = $request->get('lang', 'en');

        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $roleService = app(\App\Services\RoleService::class);
        $superAdminRole = $roleService->getRoleBySlug(RoleConstants::EMPLOYEEE_SUPER_ADMIN);
        $adminRole = $roleService->getRoleBySlug(RoleConstants::ADMINISTRATOR);

        // Build base query with only necessary joins
        $query = Opportunity::query()
            ->leftJoin('lead_sources', 'opportunities.opportunity_source', '=', 'lead_sources.id')
            ->join('opportunity_statuses', 'opportunities.opportunity_status_id', '=', 'opportunity_statuses.id')
            ->select([
                'opportunities.opportunity_source',
                \DB::raw('COALESCE(lead_sources.name, "Unknown") as source_name'),
                \DB::raw('COUNT(*) as total_leads'),
                \DB::raw('SUM(CAST(opportunities.opportunity_value AS DECIMAL(10,2))) as total_value'),
                \DB::raw('SUM(CASE WHEN LOWER(opportunity_statuses.status) = "open" THEN 1 ELSE 0 END) as open'),
                \DB::raw('SUM(CASE WHEN LOWER(opportunity_statuses.status) = "won" THEN 1 ELSE 0 END) as won'),
                \DB::raw('SUM(CASE WHEN LOWER(opportunity_statuses.status) = "lost" THEN 1 ELSE 0 END) as lost'),
                \DB::raw('SUM(CASE WHEN LOWER(opportunity_statuses.status) = "abandon" THEN 1 ELSE 0 END) as abandon'),
            ])
            ->groupBy('opportunities.opportunity_source', \DB::raw('COALESCE(lead_sources.name, "Unknown")'));

        // Restrict access for non-admin users
        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            $query->where(function ($q) use ($user) {
                $q->where('opportunities.owner_id', $user->id)
                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                    $followerQuery->where('employees.id', $user->id);
                });
            });
        }

        if ($request->filled('pipeline_id')) {
            $query->where('opportunities.pipline_id', $request->pipeline_id);
        }

        // Get aggregated results
        $results = $query->get();

        // Format data with translations
        $data = $results->map(function ($item) use ($lang) {
            $totalLeads = $item->total_leads;
            $won = $item->won ?? 0;
            $winRate = $totalLeads > 0 ? ($won / $totalLeads) * 100 : 0;
            
            $sourceName = $item->source_name ?? 'Unknown';
            $translatedSource = DynamicTranslator::auto_translate($sourceName, $lang);
            
            return [
                'source' => !empty($translatedSource) ? $translatedSource : DynamicTranslator::auto_translate('Unknown', $lang),
                'total_leads' => $totalLeads,
                'total_value' => (float) $item->total_value,
                'win_rate' => round($winRate, 2),
                'open' => $item->open ?? 0,
                'won' => $won,
                'lost' => $item->lost ?? 0,
                'abandon' => $item->abandon ?? 0,
            ];
        })->sortByDesc('total_leads')->values();

        // Pagination
        $page = $request->get('page', 1);
        $limit = $request->get('limit', 10);
        $total = $data->count();

        $paginatedItems = $data->forPage($page, $limit)->values();

        $paginator = new \Illuminate\Pagination\LengthAwarePaginator(
            $paginatedItems,
            $total,
            $limit,
            $page,
            ['path' => $request->url(), 'query' => $request->query()]
        );
        
        return [
            'data' => $paginatedItems,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ];
    }


    public function getPipelineRevenueStats($request, $user)
    {
        $roleService = app(\App\Services\RoleService::class);
        $superAdminRole = $roleService->getRoleBySlug(RoleConstants::EMPLOYEEE_SUPER_ADMIN);
        $adminRole = $roleService->getRoleBySlug(RoleConstants::ADMINISTRATOR);
        $lang = $request->get('lang', 'en');
        
        $baseQuery = Opportunity::where('record_status', 1)
        ->whereHas('opportunityStatus', function ($q) {
            $q->whereNotIn(DB::raw('LOWER(status)'), ['lost', 'abandon']);
        });

         // role restriction (same logic, reused)
            if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
                $baseQuery->where(function ($q) use ($user) {
                    $q->where('owner_id', $user->id)
                    ->orWhereHas('followers', function ($f) use ($user) {
                        $f->where('employees.id', $user->id);
                    });
                });
            }

        // Apply optional date range to base totals so "All" matches the chart range
        if ($request->filled('start_date')) {
            $baseQuery->whereDate('updated_at', '>=', $request->start_date);
        }

        if ($request->filled('end_date')) {
            $baseQuery->whereDate('updated_at', '<=', $request->end_date);
        }

        if ($request->filled('pipeline_id')) {
            // Fetch all stages for the pipeline to ensure even empty stages are returned
            $stages = OpportunityStage::where('pipline_id', $request->pipeline_id)
                ->orderBy('order')
                ->get();

            // Build aggregation query for opportunities grouped by stage
            $query = Opportunity::query()
                ->select([
                    'opportunity_stage_id',
                    \DB::raw('COUNT(*) as total_leads'),
                    \DB::raw('SUM(CAST(opportunity_value AS DECIMAL(10,2))) as total_revenue'),
                ])
                ->where('record_status', 1)
                ->where('pipline_id', $request->pipeline_id)
                ->groupBy('opportunity_stage_id');

            // Restrict access for non-admin users
            if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
                $query->where(function ($q) use ($user) {
                    $q->where('owner_id', $user->id)
                    ->orWhereHas('followers', function ($followerQuery) use ($user) {
                        $followerQuery->where('employees.id', $user->id);
                    });
                });
            }

            // Optional: filter by date range
            if ($request->filled('start_date')) {
                $query->whereDate('updated_at', '>=', $request->start_date);
            }

            if ($request->filled('end_date')) {
                $query->whereDate('updated_at', '<=', $request->end_date);
            }

            // Get aggregated results
            $results = $query->get()->keyBy('opportunity_stage_id');

            // Map stages to include aggregated data
            $data = $stages->map(function ($stage) use ($results, $lang) {
                $stageData = $results->get($stage->id);
                
                return [
                    'pipeline' => DynamicTranslator::auto_translate($stage->name, $lang),
                    'total_leads' => $stageData->total_leads ?? 0,
                    'total_revenue' => $stageData ? (float) $stageData->total_revenue : 0,
                ];
            });

            // Calculate totals from aggregated data
            $totals = [
                'total_leads' => $results->sum('total_leads'),
                'total_revenue' => number_format($results->sum('total_revenue')),
            ];


        } else {
            // Build aggregation query grouped by pipeline
            $query = Opportunity::query()
                ->leftJoin('piplines', 'opportunities.pipline_id', '=', 'piplines.id')
                ->select([
                    'opportunities.pipline_id',
                    \DB::raw('COALESCE(piplines.name, "Unknown") as pipeline_name'),
                    \DB::raw('COUNT(*) as total_leads'),
                    \DB::raw('SUM(CAST(opportunities.opportunity_value AS DECIMAL(10,2))) as total_revenue'),
                ])
                ->where('opportunities.record_status', 1)
                ->groupBy('opportunities.pipline_id', \DB::raw('COALESCE(piplines.name, "Unknown")'));

            // Restrict access for non-admin users
            if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
                $query->where(function ($q) use ($user) {
                    $q->where('opportunities.owner_id', $user->id)
                    ->orWhereHas('followers', function ($followerQuery) use ($user) {
                        $followerQuery->where('employees.id', $user->id);
                    });
                });
            }

            // Optional: filter by date range
            if ($request->filled('start_date')) {
                $query->whereDate('opportunities.updated_at', '>=', $request->start_date);
            }

            if ($request->filled('end_date')) {
                $query->whereDate('opportunities.updated_at', '<=', $request->end_date);
            }

            // Get aggregated results
            $results = $query->get();

            $data = $results->map(function ($item) use ($lang) {
                $pipelineName = $item->pipeline_name ?? 'Unknown';
                $translatedName = DynamicTranslator::auto_translate($pipelineName, $lang);
                
                return [
                    'pipeline' => !empty($translatedName) ? $translatedName : $pipelineName,
                    'total_leads' => $item->total_leads,
                    'total_revenue' => (float) $item->total_revenue,
                ];
            })->values();

            // Calculate totals from aggregated data
            $totals = [
    'total_leads' => (clone $baseQuery)->count(),
    'total_revenue' => number_format(
        (clone $baseQuery)->sum('opportunity_value')
    ),
];

        }

        return [
            'data' => $data,
            'total' => $totals,
        ];
    }

    /**
     * Helper: Apply user-based access restriction
     */
    private function applyUserFilter($query, $user)
    {
        $roleService = app(\App\Services\RoleService::class);
        $superAdminRole = $roleService->getRoleBySlug(RoleConstants::EMPLOYEEE_SUPER_ADMIN);
        $adminRole = $roleService->getRoleBySlug(RoleConstants::ADMINISTRATOR);

        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            $query->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                    $followerQuery->where('employees.id', $user->id); // fully qualified
                });
            });
        }
    }
}
