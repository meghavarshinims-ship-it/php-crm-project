<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Contact;

class ReportController extends Controller
{

    public function getSalesPerformance(Request $request)
    {
        $request->validate([
            'from' => 'required|date',
            'to' => 'required|date',
            'ownerIds' => 'array|nullable',
            'sourceIds' => 'array|nullable',
        ]);

        $from = $request->from;
        $to = $request->to;
        $ownerIds = $request->ownerIds ?? [];
        $sourceIds = $request->sourceIds ?? [];

        $results = Opportunity::query()
            ->with('owner:id,username')
            ->when($from && $to, fn($q) => $q->whereBetween('created_at', [$from, $to]))
            ->when(!empty($ownerIds), fn($q) => $q->whereIn('owner_id', $ownerIds))
            ->when(!empty($sourceIds), fn($q) => $q->whereIn('source_id', $sourceIds))
            ->get()
            ->groupBy(fn($opp) => $opp->owner?->username ?? 'Unknown')
            ->map(function ($group, $username) {
                $total = $group->count();
                $won = $group->whereNotNull('won_at')->count();
                $totalValue = $group->whereNotNull('won_at')->sum('opportunity_value');

                return [
                    'Salesperson' => $username,
                    'Total_Opportunities' => $total,
                    'Deals_Won' => $won,
                    'Total_Value' => $totalValue,
                    'Average_Deal_Size' => $won > 0 ? round($totalValue / $won, 2) : 0,
                    'Win_Rate' => $total > 0 ? round(($won / $total) * 100, 2) : 0,
                ];
            })
            ->values();

        return response()->json([
            'status' => true,
            'message' => 'Sales performance report fetched successfully.',
            'data' => $results,
        ]);
    }

    public function getLostOpportunities(Request $request)
    {
        $request->validate([
            'from' => 'required|date',
            'to' => 'required|date',
            'ownerIds' => 'array|nullable',
            'sourceIds' => 'array|nullable',
        ]);

        $from = $request->from;
        $to = $request->to;
        $ownerIds = $request->ownerIds ?? [];
        $sourceIds = $request->sourceIds ?? [];

        $results = Opportunity::query()
            ->with('owner:id,first_name,last_name')
            ->select(
                'opportunity_name as Opportunity',
                'source as Source',
                'opportunity_value as Value',
                'last_stage_changed_at as Stage',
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
                unset($item->owner, $item->owner_id);
                return $item;
            });

        return response()->json([
            'status' => true,
            'message' => 'Lost opportunities report fetched successfully.',
            'data' => $results,
        ]);
    }

    public function getContactsAndOpportunities(Request $request)
    {
        $request->validate([
            'from' => 'required|date',
            'to' => 'required|date',
            'sources' => 'array|nullable',
            'ownerIds' => 'array|nullable',
        ]);

        $from = $request->from;
        $to = $request->to;
        $sources = $request->sources ?? [];
        $owners = $request->ownerIds ?? [];

        $results = Contact::query()
            ->withCount([
                'opportunities as Opportunities' => function ($query) use ($from, $to, $owners) {
                    $query->when($from && $to, fn($q) => $q->whereBetween('created_at', [$from, $to]))
                        ->when(!empty($owners), fn($q) => $q->whereIn('owner_id', $owners));
                },
                'opportunities as Deals_Won' => function ($query) use ($from, $to, $owners) {
                    $query->when($from && $to, fn($q) => $q->whereBetween('created_at', [$from, $to]))
                        ->when(!empty($owners), fn($q) => $q->whereIn('owner_id', $owners))
                        ->whereNotNull('won_at');
                },
            ])
            ->withSum([
                'opportunities as Revenue' => function ($query) use ($from, $to, $owners) {
                    $query->when($from && $to, fn($q) => $q->whereBetween('created_at', [$from, $to]))
                        ->when(!empty($owners), fn($q) => $q->whereIn('owner_id', $owners))
                        ->whereNotNull('won_at');
                },
            ], 'opportunity_value')
            ->select('source', DB::raw('COUNT(DISTINCT id) as Total_Leads'))
            ->when(!empty($sources), fn($q) => $q->whereIn('source', $sources))
            ->groupBy('source')
            ->get()
            ->map(function ($item) {
                $item->Conversion_Rate = $item->Total_Leads > 0
                    ? round(($item->Deals_Won / $item->Total_Leads) * 100, 2)
                    : 0;
                return $item;
            });

        return response()->json([
            'status' => true,
            'message' => 'Contacts and opportunities report fetched successfully.',
            'data' => $results,
        ]);
    }
    public function getContactConversionReport(Request $request)
    {
        $request->validate([
            'from' => 'required|date',
            'to' => 'required|date',
            'sources' => 'array|nullable',
            'ownerIds' => 'array|nullable',
            'status' => 'nullable|string|in:All,Converted,Not Converted',
        ]);

        $from = $request->from;
        $to = $request->to;
        $sources = $request->sources ?? [];
        $owners = $request->ownerIds ?? [];
        $status = $request->status ?? 'All';

        $results = Contact::query()
            ->select([
                'contacts.first_name as Contact_Name',
                'contacts.source as Source',
                'contacts.created_at as Contact_Date',
                DB::raw('COUNT(opportunities.id) as Opportunities'),
                DB::raw('COALESCE(SUM(CASE WHEN opportunities.won_at IS NOT NULL THEN opportunities.opportunity_value ELSE 0 END), 0) as Total_Value'),
                DB::raw("
                CASE 
                    WHEN COUNT(opportunities.id) > 0 THEN 'Converted'
                    ELSE 'Not Converted'
                END as Conversion_Status
            ")
            ])
            ->leftJoin('opportunities', function ($join) use ($owners) {
                $join->on('opportunities.contact_id', '=', 'contacts.id');
                if (!empty($owners)) {
                    $join->whereIn('opportunities.owner_id', $owners);
                }
            })
            ->whereBetween('contacts.created_at', [$from, $to])
            ->when(!empty($sources), function ($query) use ($sources) {
                $query->whereIn('contacts.source', $sources);
            })
            ->groupBy('contacts.first_name', 'contacts.source', 'contacts.created_at')
            ->when($status !== 'All', function ($query) use ($status) {
                if ($status === 'Converted') {
                    $query->havingRaw('COUNT(opportunities.id) > 0');
                } elseif ($status === 'Not Converted') {
                    $query->havingRaw('COUNT(opportunities.id) = 0');
                }
            })
            ->orderByDesc('contacts.created_at')
            ->get();

        return response()->json([
            'status' => true,
            'message' => 'Contacts conversion report fetched successfully.',
            'data' => $results,
        ]);
    }
}
