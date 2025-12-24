<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Contact;
use Carbon\Carbon;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\GenericReportExport;
use App\Services\EmailSequenceService;
use App\Http\Resources\ContactsOpportunitiesReportResource;
use App\Http\Resources\SalesPerformanceReportResource;
use App\Http\Resources\ContactConversionReportResource;



class ReportController extends Controller
{
    protected EmailSequenceService $emailSequenceService;

    public function __construct(EmailSequenceService $emailSequenceService)
    {
        $this->emailSequenceService = $emailSequenceService;
    }

 public function getSalesPerformance(Request $request)
{
    $request->validate([
        'from' => 'nullable|date',
        'to' => 'nullable|date',
        'ownerIds' => 'array|nullable',
        'sourceIds' => 'array|nullable',
        'statusIds' => 'array|nullable',
        'limit' => 'nullable|integer|min:1',
        'export' => 'nullable|string|in:excel',
        'sort_by' => 'nullable|string',
        'sort_order' => 'nullable|in:asc,desc',
        'lang' => 'nullable|string', // Add language parameter
    ]);

    $from = $request->from ? Carbon::parse($request->from)->startOfDay() : Carbon::today()->startOfDay();
    $to = $request->to ? Carbon::parse($request->to)->endOfDay() : Carbon::today()->endOfDay();
    $ownerIds = $request->ownerIds ?? [];
    $sourceIds = $request->sourceIds ?? [];
    $statusIds = $request->statusIds ?? [];
    $limit = $request->limit ?? config('crm.limit');
    $page = $request->input('page', 1);
    $lang = $request->input('lang', 'en'); // Get language

    $results = Opportunity::query()
        ->with('owner:id,first_name,last_name,username')
        ->when($from && $to, fn($q) => $q->whereBetween('created_at', [$from, $to]))
        ->when(!empty($ownerIds), fn($q) => $q->whereIn('owner_id', $ownerIds))
        ->when(!empty($sourceIds), fn($q) => $q->whereIn('source_id', $sourceIds))
        ->when(!empty($statusIds), fn($q) => $q->whereIn('opportunity_status_id', $statusIds))
        ->get()
        ->groupBy(function ($opp) {
            $first = $opp->owner->first_name ?? '';
            $last  = $opp->owner->last_name ?? '';

            $fullName = trim($first . ' ' . $last);
            return $fullName !== '' ? $fullName : 'Unknown';
        })
        ->map(function ($group, $name) {
            $total = $group->count();
            $won = $group->where('opportunity_status_id', 3)->count();
            $totalValue = $group->where('opportunity_status_id', 3)->sum('opportunity_value');
            
            $winRate = $total > 0 ? round(($won / $total) * 100, 2) : 0;
            return [
                'Salesperson'          => $name,
                'Total_Opportunities'  => $total > 0 ? (string)$total : "0",
                'Deals_Won'            => $won > 0 ? (string)$won : "0",
                'Total_Value'          => $totalValue > 0 ? "$ ".(string)$totalValue : "$ 0",
                'Average_Deal_Size'    => $won > 0 ? (string)round($totalValue / $won, 2) : "0",
                'Win_Rate'             => (string)$winRate, // stored PURE number string
            ];
        })
        ->values();

    $sortBy = $request->sort_by ?? 'Salesperson';
    $sortDir = $request->sort_order ?? 'asc';
    $allowedSortColumns = [
        'Salesperson',
        'Total_Opportunities',
        'Deals_Won',
        'Total_Value',
        'Average_Deal_Size',
        'Win_Rate',
    ];

    if (in_array($sortBy, $allowedSortColumns)) {
        $results = $results->sortBy(
            fn($item) => is_numeric($item[$sortBy]) ? floatval($item[$sortBy]) : $item[$sortBy],
            SORT_REGULAR,
            $sortDir === 'desc'
        )->values();
    }

    $results = $results->map(function ($row) {
        foreach ($row as $key => $value) {
            if (str_ends_with($key, '_Rate')) {
                $row[$key] = $value . ' %';
            }
        }
        return $row;
    });

    if ($request->export === 'excel') {
        return Excel::download(new GenericReportExport(
            $results,
            [
                'Salesperson',
                'Total Opportunities',
                'Deals Won',
                'Total Value',
                'Average Deal Size',
                'Win Rate (%)'
            ]
        ), 'lead_conversion_report.xlsx');
    }

    $offset = ($page - 1) * $limit;
    $paginated = $results->slice($offset, $limit)->values();

    // Apply resource transformation for API response
    $customRequest = new \Illuminate\Http\Request();
    $customRequest->merge(['lang' => $lang]);
    
    $transformedData = SalesPerformanceReportResource::collection($paginated)
        ->toArray($customRequest);

    // Convert back to original format if needed (maintains compatibility)
    $formattedData = collect($transformedData)->map(function ($item) {
        return [
            'Salesperson' => $item['Salesperson'],
            'Total_Opportunities' => (string) $item['Total_Opportunities'],
            'Deals_Won' => (string) $item['Deals_Won'],
            'Total_Value' => $item['Total_Value'],
            'Average_Deal_Size' => $item['Average_Deal_Size'],
            'Win_Rate' => $item['Win_Rate'],
        ];
    })->toArray();

    return $this->emailSequenceService->jsonResponse([
        'data' => [
            'data' => $formattedData,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => $results->count(),
                'last_page' => ceil($results->count() / $limit),
            ],
            'sorting' => [
                'sort_by' => $sortBy,
                'sort_order' => $sortDir
            ]
        ]
    ], 'Sales performance report fetched successfully.', 'No data found.');
}


    public function getLostOpportunities(Request $request)
    {
        $request->validate([
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'ownerIds' => 'array|nullable',
            'sourceIds' => 'array|nullable',
            'limit' => 'nullable|integer|min:1',
            'export' => 'nullable|string|in:excel',
            'sort_by' => 'nullable|string',
            'sort_order' => 'nullable|in:asc,desc',
        ]);

        $from = $request->from ? Carbon::parse($request->from)->startOfDay() : Carbon::today()->startOfDay();
        $to = $request->to ? Carbon::parse($request->to)->endOfDay() : Carbon::today()->endOfDay();
        $ownerIds = $request->ownerIds ?? [];
        $sourceIds = $request->sourceIds ?? [];
        $limit = $request->limit ?? 1000;
        $page = $request->input('page', 1);
        $sortBy = $request->sort_by ?? 'Lost_Date';
        $sortDir = $request->sort_order ?? 'desc';
        $allowedSortColumns = [
            'Opportunity',
            'Source',
            'Value',
            'Stage',
            'Lost_Date',
            'Owner'
        ];

        // fallback if invalid sort column received
        if (!in_array($sortBy, $allowedSortColumns)) {
            $sortBy = 'Lost_Date';
        }

        $results = Opportunity::query()
            ->with('owner:id,first_name,last_name')
            ->join('opportunity_stages', 'opportunity_stages.id', '=', 'opportunities.opportunity_stage_id')
            ->join('lead_sources', 'lead_sources.id', '=', 'opportunities.source_id')
            ->select(
                'opportunity_name as Opportunity',
                'lead_sources.name as Source',
                'opportunity_value as Value',
                'opportunity_stages.name as Stage',
                'lost_at as Lost_Date',
                'owner_id'
            )
            ->when($from && $to, fn($q) => $q->whereBetween('lost_at', [$from, $to]))
            ->when(!empty($ownerIds), fn($q) => $q->whereIn('owner_id', $ownerIds))
            ->when(!empty($sourceIds), fn($q) => $q->whereIn('source_id', $sourceIds))
            ->whereNotNull('lost_at')
            ->orderByDesc('lost_at')
            ->get()
            ->map(function ($item) {
                $item->Owner = trim(($item->owner->first_name ?? '') . ' ' . ($item->owner->last_name ?? ''));
                $item->Value = '$' . number_format((float) $item->Value, 2);
                $item->Lost_Date = Carbon::parse($item->Lost_Date)->format('m/d/Y');
                unset($item->owner, $item->owner_id);
                return $item;
            })
            ->values();

        if (!empty($results)) {
            $results = collect($results)->sortBy(
                $sortBy,
                SORT_REGULAR,
                $sortDir === 'desc'
            )->values();
        }

        if ($request->export === 'excel') {
            $filters = [
                'From' => $from->format('Y-m-d'),
                'To' => $to->format('Y-m-d'),
                'Owner IDs' => !empty($ownerIds) ? implode(', ', $ownerIds) : 'All',
                'Source IDs' => !empty($sourceIds) ? implode(', ', $sourceIds) : 'All',
            ];
            return Excel::download(new GenericReportExport($results, [
                'Opportunity',
                'Source',
                'Value',
                'Stage',
                'Lost Date',
                'Owner'
            ], $filters), 'lost_opportunities_report.xlsx');
        }

        $offset = ($page - 1) * $limit;
        $paginatedData = $results->slice($offset, $limit)->values();

        $data = [
            'data' => $paginatedData,
            'pagination' => $this->paginateMeta($results->count(), $page, $limit),
            'sorting' => [
                'sort_by' => $sortBy,
                'sort_order' => $sortDir
            ]
        ];

        return $this->emailSequenceService->jsonResponse(
            $data,
            'Lost opportunities report fetched successfully.',
            'No data found.'
        );
    }

    /**
     * 👥 3️⃣ Contacts vs Opportunities Report
     */
public function getContactsAndOpportunities(Request $request)
{
    $request->validate([
        'from' => 'nullable|date',
        'to' => 'nullable|date',
        'sourceIds' => 'array|nullable',
        'ownerIds' => 'array|nullable',
        'limit' => 'nullable|integer|min:1',
        'export' => 'nullable|string|in:excel',
        'sort_by' => 'nullable|string',
        'sort_order' => 'nullable|in:asc,desc',
        'lang' => 'nullable|string', // Add this line only
    ]);

    $from = $request->from ? Carbon::parse($request->from)->startOfDay() : Carbon::today()->startOfDay();
    $to = $request->to ? Carbon::parse($request->to)->endOfDay() : Carbon::today()->endOfDay();
    $sourceIds = $request->sourceIds ?? [];
    $ownerIds = $request->ownerIds ?? [];
    $limit = $request->limit ?? 1000;
    $page = $request->input('page', 1);
    $lang = $request->input('lang', 'en'); // Add this line only

    $allowedSortColumns = [
        'Source' => 'contacts.source',
        'Total_Leads' => 'Total_Leads',
        'Opportunities' => 'Opportunities',
        'Deals_Won' => 'Deals_Won',
        'Revenue' => 'Revenue',
        'Conversion_Rate' => 'Conversion_Rate'
    ];

    $sortBy = $request->sort_by;
    $sortDir = $request->sort_order ?? 'asc';

    $results = Contact::Leftjoin('opportunities', 'opportunities.contact_id', '=', 'contacts.id')
        ->select(
            'contacts.source as Source',
            DB::raw('CAST(COUNT(DISTINCT contacts.id) AS CHAR) as Total_Leads'),
            DB::raw('CAST(COUNT(DISTINCT opportunities.id) AS CHAR) as Opportunities'),
            DB::raw('SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN 1 ELSE 0 END) as Deals_Won'),
            DB::raw("ROUND((SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN 1 ELSE 0 END) / NULLIF(COUNT(DISTINCT contacts.id), 0)) * 100, 2) as Conversion_Rate"),
            DB::raw('COALESCE(SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN opportunities.opportunity_value ELSE 0 END), 0) as Revenue')
        )
        ->when($from && $to, fn($q) => $q->whereBetween('contacts.created_at', [$from, $to]))
        ->when(!empty($sourceIds), fn($q) => $q->whereIn('contacts.source_id', $sourceIds))
        ->when(!empty($ownerIds), fn($q) => $q->whereIn('contacts.owner_id', $ownerIds))
        ->groupBy('contacts.source');

    if ($sortBy && isset($allowedSortColumns[$sortBy])) {
        $results->orderBy($allowedSortColumns[$sortBy], $sortDir);
    } else {
        $results->orderBy('contacts.source', 'asc');
    }
    $results = $results->get()->map(function ($row) {
        $row->Conversion_Rate = $row->Conversion_Rate . ' %';
        $row->Revenue= '$' . number_format((float) $row->Revenue, 2);
        return $row;
    });
    
    if ($request->export === 'excel') {
        $filters = [
            'From' => $from->format('Y-m-d'),
            'To' => $to->format('Y-m-d'),
            'Owner IDs' => !empty($owners) ? implode(', ', $owners) : 'All',
            'Source IDs' => !empty($sources) ? imploke(', ', $sources) : 'All',
        ];
        return Excel::download(new GenericReportExport($results, [
            'Source',
            'Total Leads',
            'Opportunities',
            'Deals Won',
            'Conversion Rate (%)',
            'Revenue'
        ], $filters), 'contacts_opportunities_report.xlsx');
    }

 // ... existing code ...

$offset = ($page - 1) * $limit;
$paginatedData = $results->slice($offset, $limit)->values();

// Create request with lang
$customRequest = new \Illuminate\Http\Request();
$customRequest->merge(['lang' => $lang]);

// Transform data - this will keep the original field names
$transformedData = ContactsOpportunitiesReportResource::collection($paginatedData)
    ->toArray($customRequest);

$data = [
    'data' => $transformedData, // Now it has same structure as before
    'pagination' => $this->paginateMeta($results->count(), $page, $limit),
    'sorting' => [
        'sort_by' => $sortBy,
        'sort_order' => $sortDir
    ]
];

return $this->emailSequenceService->jsonResponse([
    'data' => $data,
], 'Contacts and opportunities report fetched successfully.', 'No data found.');

}

    /**
     * 🔁 4️⃣ Contact Conversion Report
     */
   public function getContactConversionReport(Request $request)
{
    $request->validate([
        'from' => 'nullable|date',
        'to' => 'nullable|date',
        'sourceIds' => 'array|nullable',
        'ownerIds' => 'array|nullable',
        'status' => 'array|nullable',
        'limit' => 'nullable|integer|min:1',
        'export' => 'nullable|string|in:excel',
        'sort_by' => 'nullable|string',
        'sort_order' => 'nullable|in:asc,desc',
        'lang' => 'nullable|string', // Add language parameter
    ]);

    $from = $request->from ? Carbon::parse($request->from)->startOfDay() : Carbon::today()->startOfDay();
    $to = $request->to ? Carbon::parse($request->to)->endOfDay() : Carbon::today()->endOfDay();

    $sources = $request->sourceIds ?? [];
    $owners = $request->ownerIds ?? [];
    $statuses = $request->status ?? [];
    $limit = $request->limit ?? 1000;
    $page = $request->input('page', 1);
    $lang = $request->input('lang', 'en'); // Get language

    $allowedSort = [
        'Contact_Name' => 'Contact_Name',
        'Source' => 'Source',
        'Contact_Date' => 'Contact_Date',
        'Opportunities' => 'Opportunities',
        'Total_Value' => 'Total_Value',
        'Conversion_Status' => 'Conversion_Status',
    ];

    $sortBy = $request->sort_by;
    $sortDir = $request->sort_order ?? 'asc';

    $results = Contact::query()
        ->select([
            'contacts.first_name as Contact_Name',
            'lead_sources.name as Source',
            'contacts.created_at as Contact_Date',
            DB::raw('CAST(COUNT(opportunities.id) AS CHAR) as Opportunities'),
            DB::raw('COALESCE(SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN opportunities.opportunity_value ELSE 0 END), 0) as Total_Value'),
            DB::raw("
            CASE 
                WHEN COUNT(opportunities.id) > 0 THEN 'Converted'
                ELSE 'Not Converted'
            END as Conversion_Status
        ")
        ])
        ->leftJoin('opportunities', function ($join) {
            $join->on('opportunities.contact_id', '=', 'contacts.id');
        })
        ->leftjoin('lead_sources', 'lead_sources.id', '=', 'contacts.source_id')
        ->when(!empty($owners), function ($query) use ($owners) {
            $query->whereIn('contacts.owner_id', $owners);
        })
        ->whereBetween('contacts.created_at', [$from, $to])
        ->when(!empty($sources), function ($query) use ($sources) {
            $query->whereIn('contacts.source_Id', $sources);
        })
        ->groupBy('contacts.first_name', 'lead_sources.name', 'contacts.created_at')

        // MULTI-SELECT STATUS FILTER (Converted / Not Converted)
        ->when(!empty($statuses), function ($query) use ($statuses) {
            $conditions = [];

            if (in_array('Converted', $statuses)) {
                $conditions[] = 'COUNT(opportunities.id) > 0';
            }
            if (in_array('Not Converted', $statuses)) {
                $conditions[] = 'COUNT(opportunities.id) = 0';
            }
            if (!empty($conditions)) {
                $query->havingRaw('(' . implode(' OR ', $conditions) . ')');
            }
        })
        ->orderByDesc('contacts.created_at')
        ->get()
        ->map(function ($item) {
            $item->Contact_Date = Carbon::parse($item->Contact_Date)->format('m/d/Y');
            $item->Total_Value = '$' . number_format((float) $item->Total_Value, 2);
            return $item;
        });

    if ($sortBy && isset($allowedSort[$sortBy])) {
        $results = collect($results)->sortBy(
            $allowedSort[$sortBy],
            SORT_NATURAL,
            $sortDir === 'desc'
        )->values();
    } else {
        // Default: Recent contacts first
        $results = collect($results)->sortBy('Contact_Date', SORT_NATURAL, true)->values();
    }

    // EXCEL EXPORT
    if ($request->export === 'excel') {
        $filters = [
            'From' => $from->format('Y-m-d'),
            'To' => $to->format('Y-m-d'),
            'Owner IDs' => !empty($owners) ? implode(', ', $owners) : 'All',
            'Source IDs' => !empty($sources) ? implode(', ', $sources) : 'All',
            'Status' => !empty($statuses) ? implode(', ', $statuses) : 'All',
        ];

        return Excel::download(
            new GenericReportExport(
                $results,
                ['Contact Name', 'Source', 'Contact Date', 'Opportunities', 'Total Value', 'Conversion Status'],
                $filters
            ),
            'contact_conversion_report.xlsx'
        );
    }

    // PAGINATION
    $offset = ($page - 1) * $limit;
    $paginatedData = $results->slice($offset, $limit)->values();
    
    // Apply resource transformation for translation
    $customRequest = new \Illuminate\Http\Request();
    $customRequest->merge(['lang' => $lang]);
    
    $transformedData = ContactConversionReportResource::collection($paginatedData)
        ->toArray($customRequest);
    
    // Convert back to original format if needed
    $formattedData = collect($transformedData)->map(function ($item) {
        return (object) [
            'Contact_Name' => $item['Contact_Name'],
            'Source' => $item['Source'],
            'Contact_Date' => $item['Contact_Date'],
            'Opportunities' => (string) $item['Opportunities'],
            'Total_Value' => $item['Total_Value'],
            'Conversion_Status' => $item['Conversion_Status'],
        ];
    })->toArray();

    $data = [
        'data' => $formattedData,
        'pagination' => $this->paginateMeta($results->count(), $page, $limit),
        'sorting' => [
            'sort_by' => $sortBy,
            'sort_order' => $sortDir
        ]
    ];

    return $this->emailSequenceService->jsonResponse([
        'data' => $data,
    ], 'Contacts conversion report fetched successfully.', 'No data found.');
}

    private function paginateMeta($total, $page, $limit)
    {
        return [
            'current_page' => $page,
            'per_page' => $limit,
            'total' => $total,
            'last_page' => ceil($total / $limit),
        ];
    }
}
