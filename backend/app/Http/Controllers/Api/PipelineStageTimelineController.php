<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Pipline;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\OpportunityStageHistory;
use Illuminate\Http\Request;

class PipelineStageTimelineController extends Controller
{
    /**
     * Get the stage timeline for a specific pipeline.
     */
    public function getTimeline(Request $request, $pipeline_id)
    {
        // Require eager loading for extreme optimization. Avoid N+1.
        $pipeline = Pipline::with(['stages' => function ($query) {
            $query->orderBy('order', 'asc');
        }])->findOrFail($pipeline_id);

        $orderedStages = $pipeline->stages->pluck('name', 'id')->toArray();
        $orderedStageIds = array_keys($orderedStages);
        $orderedStageNames = array_values($orderedStages);

        $search = $request->query('search');

        // Fetch histories eager-loaded with single opportunities for mapping names
        $opportunitiesQuery = Opportunity::with(['contact', 'owner'])
            ->where('pipline_id', $pipeline_id);

        if (!empty($search)) {
            $opportunitiesQuery->where(function ($q) use ($search) {
                // Search by explicit opportunity name
                $q->where('name', 'like', "%{$search}%")
                  // Or fallback to contact name (if name isn't set, as UI uses this)
                  ->orWhereHas('contact', function ($cq) use ($search) {
                      $cq->where('first_name', 'like', "%{$search}%")
                         ->orWhere('last_name', 'like', "%{$search}%")
                         ->orWhere(\Illuminate\Support\Facades\DB::raw("CONCAT(first_name, ' ', last_name)"), 'like', "%{$search}%");
                  });
            });
        }

        $opportunities = $opportunitiesQuery->get();

        $opportunityHistories = OpportunityStageHistory::with('stage')
            ->where('pipline_id', $pipeline_id)
            ->whereIn('opportunity_id', $opportunities->pluck('id'))
            ->orderBy('entered_at', 'asc')
            ->get()
            ->groupBy('opportunity_id');

        $data = [];
        $now = now();

        foreach ($opportunities as $opportunity) {
            $histories = $opportunityHistories->get($opportunity->id, collect());
            
            // Re-map into stages strictly preserving the pipeline order
            $stageNodes = [];

            foreach ($orderedStageIds as $stageId) {
                // Get all history entries matching this exact stage (to support re-entry)
                $stageEntries = $histories->where('opportunity_stage_id', $stageId)->values();

                if ($stageEntries->isNotEmpty()) {
                    $totalDays = 0;
                    $entriesList = [];
                    $isCurrent = false;

                    foreach ($stageEntries as $entry) {
                        $enteredAt = $entry->entered_at;
                        $exitedAt = $entry->exited_at;

                        // Calculate dynamically to handle 'Present' seamlessly
                        $days = $enteredAt->diffInDays($exitedAt ?? $now);
                        $totalDays += $days;

                        if (is_null($exitedAt)) {
                            $isCurrent = true;
                        }

                        $entriesList[] = [
                            'entered_at' => $enteredAt ? $enteredAt->format('d-m-Y') : null,
                            'exited_at' => $exitedAt ? $exitedAt->format('d-m-Y') : 'Present',
                            'duration_days' => $days
                        ];
                    }

                    $stageNodes[] = [
                        'stage_name' => $orderedStages[$stageId],
                        'total_days' => $totalDays,
                        'entries' => $entriesList,
                        'is_current' => $isCurrent
                    ];
                } else {
                    // Not reached 
                    $stageNodes[] = [
                        'stage_name' => $orderedStages[$stageId],
                        'total_days' => null,
                        'entries' => [],
                        'is_current' => false
                    ];
                }
            }

            // Derive a visual name
            $optName = $opportunity->name ?? ($opportunity->contact ? $opportunity->contact->first_name . ' ' . $opportunity->contact->last_name : "Opportunity #".$opportunity->id);

            $data[] = [
                'opportunity_name' => $optName,
                'stages' => $stageNodes
            ];
        }

        return response()->json([
            'pipeline_id' => $pipeline->id,
            'stages' => $orderedStageNames,
            'data' => $data
        ]);
    }
}
