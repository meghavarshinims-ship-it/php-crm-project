<?php

namespace App\Services\Tenant;

use App\Models\Tenant\Opportunity;
use App\Models\Tenant\OpportunityStageHistory;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class OpportunityStageService
{
    /**
     * Record the movement of an opportunity into a new stage.
     * This will automatically close out the previous active stage.
     */
    public function recordStageMovement(Opportunity $opportunity)
    {
        // Must have both pipeline and stage
        if (!$opportunity->pipline_id || !$opportunity->opportunity_stage_id) {
            return;
        }

        $now = now();

        DB::connection('tenant')->transaction(function () use ($opportunity, $now) {
            
            // 1. Find the currently active stage history and close it
            $activeHistory = OpportunityStageHistory::where('opportunity_id', $opportunity->id)
                ->whereNull('exited_at')
                ->first();

            if ($activeHistory) {
                // If the opportunity is not actually changing stages, do nothing
                if ($activeHistory->opportunity_stage_id == $opportunity->opportunity_stage_id) {
                    return;
                }

                $enteredAt = Carbon::parse($activeHistory->entered_at);
                $durationDays = (int) $enteredAt->diffInDays($now);

                $activeHistory->update([
                    'exited_at' => $now,
                    'duration_days' => $durationDays
                ]);
            }

            // 2. Insert new active stage record
            OpportunityStageHistory::create([
                'opportunity_id' => $opportunity->id,
                'pipline_id' => $opportunity->pipline_id,
                'opportunity_stage_id' => $opportunity->opportunity_stage_id,
                'entered_at' => $now,
                'exited_at' => null,
                'duration_days' => null,
            ]);
        });
    }
}
