<?php

namespace App\Http\Controllers\Api\Report;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Contact;
use Carbon\Carbon;

class ReportController extends Controller
{

    public function getSalesPerformance(Request $request)
    {
        $request->validate([
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'ownerIds' => 'array|nullable',
            'sourceIds' => 'array|nullable',
        ]);
        $from = $request->from
            ? Carbon::parse($request->from)->startOfDay()
            : Carbon::today()->startOfDay();

        $to = $request->to
            ? Carbon::parse($request->to)->endOfDay()
            : Carbon::today()->endOfDay();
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
                $won = $group->where('opportunity_status_id', 3)->count();
                $totalValue = $group->where('opportunity_status_id', 3)->sum('opportunity_value');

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

        return $this->jsonResponse($results, 'Sales performance report fetched successfully.', 'No data found.');
    }

    public function getLostOpportunities(Request $request)
    {
        $request->validate([
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'ownerIds' => 'array|nullable',
            'sourceIds' => 'array|nullable',
        ]);

        $from = $request->from
            ? Carbon::parse($request->from)->startOfDay()
            : Carbon::today()->startOfDay();

        $to = $request->to
            ? Carbon::parse($request->to)->endOfDay()
            : Carbon::today()->endOfDay();
        $ownerIds = $request->ownerIds ?? [];
        $sourceIds = $request->sourceIds ?? [];

        $results = Opportunity::query()
            ->with('owner:id,first_name,last_name')
            ->join('opportunity_stages', 'opportunity_stages.id', '=', 'opportunities.opportunity_stage_id')
            ->select(
                'opportunity_name as Opportunity',
                'opportunity_source as Source',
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
                unset($item->owner, $item->owner_id);
                return $item;
            });

        return $this->jsonResponse($results, 'Lost opportunities report fetched successfully.', 'No data found.');
    }

    public function getContactsAndOpportunities(Request $request)
    {
        $request->validate([
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'sourceIds' => 'array|nullable',
            'ownerIds' => 'array|nullable',
        ]);
        $from = $request->from
            ? Carbon::parse($request->from)->startOfDay()
            : Carbon::today()->startOfDay();

        $to = $request->to
            ? Carbon::parse($request->to)->endOfDay()
            : Carbon::today()->endOfDay();
        $sourceIds = $request->sourceIds ?? [];
        $ownerIds = $request->ownerIds ?? [];
        $results = Contact::Leftjoin('opportunities', 'opportunities.contact_id', '=', 'contacts.id')
            ->select(
                'contacts.source as Source',
                DB::raw('COUNT(DISTINCT contacts.id) as Total_Leads'),
                DB::raw('COUNT(DISTINCT opportunities.id) as Opportunities'),
                DB::raw('SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN 1 ELSE 0 END) as Deals_Won'),
                DB::raw('COALESCE(SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN opportunities.opportunity_value ELSE 0 END), 0) as Revenue'),
                DB::raw('ROUND((SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN 1 ELSE 0 END) / NULLIF(COUNT(DISTINCT contacts.id), 0)) * 100, 2) as Conversion_Rate')
            )
            ->when($from && $to, fn($q) => $q->whereBetween('contacts.created_at', [$from, $to]))
            ->when(!empty($sourceIds), fn($q) => $q->whereIn('contacts.source_id', $sourceIds))
            ->when(!empty($ownerIds), fn($q) => $q->whereIn('contacts.owner_id', $ownerIds))
            ->groupBy('contacts.source')
            ->orderBy('contacts.source')
            ->get();

        return $this->jsonResponse($results, 'Contacts and opportunities report fetched successfully.', 'No data found.');
    }


    public function getContactConversionReport(Request $request)
    {
        $request->validate([
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'sources' => 'array|nullable',
            'ownerIds' => 'array|nullable',
            'status' => 'nullable|string|in:All,Converted,Not Converted',
        ]);

        $from = $request->from
            ? Carbon::parse($request->from)->startOfDay()
            : Carbon::today()->startOfDay();

        $to = $request->to
            ? Carbon::parse($request->to)->endOfDay()
            : Carbon::today()->endOfDay();
        $sources = $request->sources ?? [];
        $owners = $request->ownerIds ?? [];
        $status = $request->status ?? 'All';

        $results = Contact::query()
            ->select([
                'contacts.first_name as Contact_Name',
                'contacts.source as Source',
                'contacts.created_at as Contact_Date',
                DB::raw('COUNT(opportunities.id) as Opportunities'),
                DB::raw('COALESCE(SUM(CASE WHEN opportunities.opportunity_status_id = 3 THEN opportunities.opportunity_value ELSE 0 END), 0) as Total_Value'),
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
                $query->whereIn('contacts.source_Id', $sources);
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

        return $this->jsonResponse($results, 'Contacts conversion report fetched successfully.', 'No data found.');
    }


    private function jsonResponse($data, string $successMessage, string $emptyMessage)
    {
        if ($data && count($data) > 0) {
            return response()->json([
                'status' => true,
                'message' => $successMessage,
                'data' => $data,
            ], 200);
        }

        return response()->json([
            'status' => false,
            'message' => $emptyMessage,
            'data' => [],
        ], 404);
    }
}
