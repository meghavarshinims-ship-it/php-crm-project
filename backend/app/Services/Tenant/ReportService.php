<?php

namespace App\Services\Tenant;

use App\Models\Tenant\Opportunity;
use App\Models\Tenant\OpportunityStageHistory;
use Carbon\Carbon;
use Illuminate\Support\Facades\Schema;

class ReportService
{
    public static function generate(string $type, array $range, $tenantId = null)
    {
        if ($type === 'opportunity') {
            return self::generateOpportunityReport($range, $tenantId);
        }

        return [];
    }

    private static function generateOpportunityReport(array $range, $tenantId)
    {
        $startDate = $range['start'];
        $endDate = $range['end'];
        $durationLabel = $range['label'];

        $query = Opportunity::with(['owner', 'opportunityStage', 'contact'])
            ->whereBetween('created_at', [$startDate, $endDate]);

        $opportunities = $query->get();

        // Calculate Totals & States
        $totalOpps = $opportunities->count();
        $wonOpps = $opportunities->whereNotNull('won_at')->count();
        $lostOpps = $opportunities->whereNotNull('lost_at')->count();
        $inProgress = $totalOpps - ($wonOpps + $lostOpps);
        
        $revenueClosed = $opportunities->whereNotNull('won_at')->sum('opportunity_value');
        $pipelineValue = $opportunities->sum('opportunity_value');
        
        $conversionRate = $totalOpps > 0 ? round(($wonOpps / $totalOpps) * 100, 2) : 0;

        // Top Performing Pipeline logic (Simplified via stage groupings if multiple pipelines exist)
        // Highest Value Opportunity
        $highestValueOpp = $opportunities->sortByDesc('opportunity_value')->first();

        // Stage-Level Summary
        $histories = OpportunityStageHistory::with('stage')
            ->whereBetween('entered_at', [$startDate, $endDate])
            ->get();

        $stageSummaryMap = [];
        $now = now();

        foreach ($histories as $history) {
            if (!$history->stage) continue;
            
            $stageName = $history->stage->name;
            if (!isset($stageSummaryMap[$stageName])) {
                $stageSummaryMap[$stageName] = [
                    'stage_name' => $stageName,
                    'opportunity_ids' => [],
                    'total_days' => 0,
                    'total_value' => 0
                ];
            }

            $stageSummaryMap[$stageName]['opportunity_ids'][] = $history->opportunity_id;
            
            $entered = \Carbon\Carbon::parse($history->entered_at);
            $exited = $history->exited_at ? \Carbon\Carbon::parse($history->exited_at) : clone $now;
            
            $days = max(0, ($exited->getTimestamp() - $entered->getTimestamp()) / 86400);
            $stageSummaryMap[$stageName]['total_days'] += $days;
        }

        $formattedStageSummary = [];
        foreach ($stageSummaryMap as $stageName => $data) {
            $uniqueIds = array_unique($data['opportunity_ids']);
            $totalCount = count($uniqueIds);
            
            // Calculate Value for those unique opportunities
            $stageOptValue = $opportunities->whereIn('id', $uniqueIds)->sum('opportunity_value');

            $formattedStageSummary[] = [
                'stage_name' => $stageName,
                'total_opportunities' => $totalCount,
                'total_value' => round($stageOptValue, 2),
                'average_days' => $totalCount > 0 ? round($data['total_days'] / $totalCount, 2) : 0
            ];
        }

        // Top 5 Opportunities Data Table
        $topOpportunities = $opportunities->sortByDesc('opportunity_value')->take(5)->map(function ($opp) {
            return [
                'name' => $opp->opportunity_name ?? 'Opportunity #' . $opp->id,
                'client' => $opp->contact ? ($opp->contact->first_name . ' ' . $opp->contact->last_name) : 'N/A',
                'stage' => $opp->opportunityStage ? $opp->opportunityStage->name : 'N/A',
                'value' => number_format($opp->opportunity_value, 2),
                'owner' => $opp->owner ? ($opp->owner->first_name) : 'Unassigned',
            ];
        })->values()->toArray();

        return [
            'duration_label' => $durationLabel,
            'start_date' => $startDate->format('M d, Y'),
            'end_date' => $endDate->format('M d, Y'),
            'summary' => [
                'total_opportunities' => $totalOpps,
                'won' => $wonOpps,
                'lost' => $lostOpps,
                'in_progress' => $inProgress,
            ],
            'highlights' => [
                'revenue_closed' => number_format($revenueClosed, 2),
                'pipeline_value' => number_format($pipelineValue, 2),
                'conversion_rate' => $conversionRate . '%',
                'top_pipeline' => 'Main Pipeline',
                'highest_value' => $highestValueOpp ? number_format($highestValueOpp->opportunity_value, 2) : '0.00',
            ],
            'stages' => $formattedStageSummary,
            'top_opportunities' => $topOpportunities
        ];
    }
}
