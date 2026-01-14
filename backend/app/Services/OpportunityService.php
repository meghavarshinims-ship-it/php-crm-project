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
    public function getClosedRevenueStats($user)
    {
        $now = Carbon::now();

        $thisMonthStart = $now->copy()->startOfMonth();
        $thisMonthEnd   = $now->copy()->endOfMonth();
        $lastMonthStart = $now->copy()->subMonth()->startOfMonth();
        $lastMonthEnd   = $now->copy()->subMonth()->endOfMonth();

        $query = Opportunity::where('record_status', 1)
            ->whereHas('opportunityStatus', function ($q) {
                $q->whereRaw('LOWER(status) = ?', ['won']);
            });

        $this->applyUserFilter($query, $user);

        $totalClosedRevenue = (clone $query)->sum('opportunity_value');
        $thisMonthRevenue = (clone $query)->whereBetween('created_at', [$thisMonthStart, $thisMonthEnd])->sum('opportunity_value');
        $lastMonthRevenue = (clone $query)->whereBetween('created_at', [$lastMonthStart, $lastMonthEnd])->sum('opportunity_value');

        $pointsChange = $thisMonthRevenue - $lastMonthRevenue;
        $percentageChange = $lastMonthRevenue > 0
            ? (($thisMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100
            : ($thisMonthRevenue > 0 ? 100 : 0);

        $percentageChange = max(min($percentageChange, 100), -100);
        $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_closed_revenue'  => number_format($totalClosedRevenue),
            'this_month_revenue'    => number_format($thisMonthRevenue),
            'last_month_revenue'    => number_format($lastMonthRevenue),
            'points_change'         => round($pointsChange, 2),
            'percentage_change'     => round($percentageChange, 2),
            'trend'                 => $trend,
        ];
    }

    /**
     * Pipelined Revenue Stats
     */
    public function getPiplenedRevenueStats($user)
    {
    $roleService = app(\App\Services\RoleService::class);
            $superAdminRole = $roleService->getRoleBySlug(RoleConstants::EMPLOYEEE_SUPER_ADMIN);
            $adminRole = $roleService->getRoleBySlug(RoleConstants::ADMINISTRATOR);

        $now = Carbon::now();

        // This month range
        $thisMonthStart = $now->copy()->startOfMonth();
        $thisMonthEnd   = $now->copy()->endOfMonth();

        // Last month range
        $lastMonthStart = $now->copy()->subMonth()->startOfMonth();
        $lastMonthEnd   = $now->copy()->subMonth()->endOfMonth();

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
            ->whereBetween('created_at', [$thisMonthStart, $thisMonthEnd])
            ->sum('opportunity_value');

        // Last month revenue
        $lastMonthRevenue = (clone $query)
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

    /**
     * Contact Stats
     */
    public function getContactStats($user)
    {
        $now = Carbon::now();
        $startOfMonth = $now->copy()->startOfMonth();
        $endOfMonth = $now->copy()->endOfMonth();
        $startOfLastMonth = $now->copy()->subMonth()->startOfMonth();
        $endOfLastMonth = $now->copy()->subMonth()->endOfMonth();

        $roleSlug = $user?->role?->slug;

        // Base query with role-based restriction
        $baseQuery = Contact::query();
        if (!in_array($roleSlug, ['super_admin', 'administrator'])) {
            $baseQuery->where('agent_id', $user->id);
        }

        // Counts
        $thisMonthCount = (clone $baseQuery)->whereBetween('created_at', [$startOfMonth, $endOfMonth])->count();
        $lastMonthCount = (clone $baseQuery)->whereBetween('created_at', [$startOfLastMonth, $endOfLastMonth])->count();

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

    /**
     * Conversion Stats
     */
    public function getConversionStats($user)
    {
        $roleService = app(\App\Services\RoleService::class);
        $superAdminRole = $roleService->getRoleBySlug(\App\Constants\Role::EMPLOYEEE_SUPER_ADMIN);
        $adminRole = $roleService->getRoleBySlug(\App\Constants\Role::ADMINISTRATOR);

        $now = Carbon::now();
        $thisMonthStart = $now->copy()->startOfMonth();
        $thisMonthEnd   = $now->copy()->endOfMonth();
        $lastMonthStart = $now->copy()->subMonth()->startOfMonth();
        $lastMonthEnd   = $now->copy()->subMonth()->endOfMonth();

        // Base query for contacts
        $baseQuery = Contact::query();

        // Apply role-based restriction for non-admin users
        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            $baseQuery->where('agent_id', $user->id);
        }

        $totalContacts = $baseQuery->count();
        $totalConvertedContacts = (clone $baseQuery)->whereHas('opportunities')->count();

        $thisMonthConvertedContacts = (clone $baseQuery)->whereHas('opportunities', function ($q) use ($thisMonthStart, $thisMonthEnd) {
            $q->whereBetween('created_at', [$thisMonthStart, $thisMonthEnd]);
        })->count();

        $lastMonthConvertedContacts = (clone $baseQuery)->whereHas('opportunities', function ($q) use ($lastMonthStart, $lastMonthEnd) {
            $q->whereBetween('created_at', [$lastMonthStart, $lastMonthEnd]);
        })->count();

        $overallRate = $totalContacts ? ($totalConvertedContacts / $totalContacts) * 100 : 0;
        $thisMonthRate = $totalContacts ? ($thisMonthConvertedContacts / $totalContacts) * 100 : 0;
        $lastMonthRate = $totalContacts ? ($lastMonthConvertedContacts / $totalContacts) * 100 : 0;

        $pointsChange = $thisMonthRate - $lastMonthRate;
        $percentageChange = $lastMonthRate
            ? (($thisMonthRate - $lastMonthRate) / $lastMonthRate) * 100
            : ($thisMonthRate > 0 ? 100 : 0);
        
        $percentageChange = max(min($percentageChange, 100), -100);

        $trend = $pointsChange > 0 ? 'increase' : ($pointsChange < 0 ? 'decrease' : 'no change');

        return [
            'total_contacts' => $totalContacts,
            'total_converted_contacts' => $totalConvertedContacts,
            'overall_conversion_rate' => round($overallRate, 2),
            'this_month_converted_contacts' => $thisMonthConvertedContacts,
            'this_month_conversion_rate' => round($thisMonthRate, 2),
            'last_month_converted_contacts' => $lastMonthConvertedContacts,
            'last_month_conversion_rate' => round($lastMonthRate, 2),
            'percentage_points_change' => round($pointsChange, 2),
            'percentage_change' => round($percentageChange, 2),
            'trend' => $trend,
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

            $query = Opportunity::where('record_status', 1)
                ->whereBetween('created_at', [$startDate, $endDate])
                ->whereNotNull('opportunity_value');

            $this->applyUserFilter($query, $user);

            $opportunities = $query->get();

            $revenueByMonth = $opportunities->groupBy(function ($item) {
                return Carbon::parse($item->created_at)->format('M');
            })->map(fn($monthItems) => $monthItems->sum(fn($i) => (float) $i->opportunity_value));

            $months = collect(range(1, 12))->map(fn($m) => Carbon::create()->month($m)->format('M'));

            $chartData = $months->map(fn($month) => [
                'month' => $month,
                'value' => $revenueByMonth->get($month, 0),
            ]);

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

        $query = Opportunity::with(['pipline', 'contact', 'opportunityStatus']);

        // Restrict access for non-admin users
        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            $query->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                    $followerQuery->where('employees.id', $user->id); // fully qualified
                });
            });
        }

        if ($request->filled('pipeline_id')) {
            $query->where('pipline_id', $request->pipeline_id);
        }

        $opportunities = $query->get();

        // Group by source
        $grouped = $opportunities->groupBy('opportunity_source');

        $data = $grouped->map(function ($items, $source) use ($lang) {
            $totalLeads = $items->count();
            $totalValue = $items->sum(fn($item) => (float) $item->opportunity_value);

            $statusCounts = $items->groupBy(fn($item) => strtolower($item->opportunityStatus->status ?? DynamicTranslator::auto_translate('Unknown', $lang)))
                ->map(fn($group) => $group->count())
                ->toArray();

            $winRate = $totalLeads > 0 ? (($statusCounts['won'] ?? 0) / $totalLeads) * 100 : 0;

            return array_merge([
                'source' => DynamicTranslator::auto_translate($source, $lang) !== '' ? DynamicTranslator::auto_translate($source, $lang) :  DynamicTranslator::auto_translate('Unknown', $lang),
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


    public function getPipelineRevenueStats($request, $user)
    {
        $roleService = app(\App\Services\RoleService::class);
        $superAdminRole = $roleService->getRoleBySlug(RoleConstants::EMPLOYEEE_SUPER_ADMIN);
        $adminRole = $roleService->getRoleBySlug(RoleConstants::ADMINISTRATOR);
        $lang = $request->get('lang', 'en');

                
        $query = Opportunity::with(['pipline','opportunityStage'])->where('record_status',1);

        // Restrict access for non-admin users
        if (!in_array($user->role_id, [$superAdminRole->id, $adminRole->id])) {
            $query->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                    $followerQuery->where('employees.id', $user->id); // fully qualified
                });
            });
        }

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

            $data = $grouped->map(function ($items, $pipelineName) use ($lang) {
                $totalLeads = $items->count();
                $totalRevenue = $items->sum(fn($item) => (float) $item->opportunity_value);

                return [
                    'pipeline' => DynamicTranslator::auto_translate($pipelineName, $lang),
                    'total_leads' => $totalLeads,
                    'total_revenue' => $totalRevenue,
                ];
            })->values();

        } else {
            $grouped = $opportunities->groupBy(fn($item) => $item->pipline ? $item->pipline->name : 'Unknown');

            $data = $grouped->map(function ($items, $pipelineName) use ($lang) {
                $totalLeads = $items->count();
                $totalRevenue = $items->sum(fn($item) => (float) $item->opportunity_value);

                return [
                    'pipeline' => DynamicTranslator::auto_translate($pipelineName, $lang) ?? $pipelineName,
                    'total_leads' => $totalLeads,
                    'total_revenue' => $totalRevenue,
                ];
            })->values();
        }

        $totals = [
            'total_leads' => $opportunities->count(),
            'total_revenue' => number_format($opportunities->sum(fn($item) => (float) $item->opportunity_value)),
        ];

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
