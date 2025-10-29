<?php

namespace App\Services;

use App\Models\Tenant\EmailSequencesScheduled;
use App\Models\Tenant\EmailSequence;
use Carbon\Carbon;
use App\Models\Tenant\EmailSequencesStep;
use App\Models\Tenant\EmailSequencesScheduledStep;


class EmailSequenceService
{
    public function triggerWelcomeEmails($model, $model_type, $model_id)
    {
        $this->emailsequencesscheduled($model, $model_type, $model_id);
    }
    private function emailsequencesscheduled($model, $model_type, $model_id)
    {
        $sequence = EmailSequence::select('id')
            ->where('record_status', 1)
            ->where('trigger_event', $model)
            ->get();
        foreach ($sequence as $seq) {
            $schedule = EmailSequencesScheduled::create([
                'trigger_for' => $model,
                'module_type' => $model_type,
                'module_id' => $model_id,
                'sequences_id' => $seq->id,
                'status' => 'opened',
                'persentage_of_come' => 0,
                'created_by' => auth()->id() ?? null,
                'created_ip' => request()->ip(),
            ]);
            $this->scheduleEmailStep($seq->id, $schedule->id);
        }
    }
    private function scheduleEmailStep($seq_id, $schedule_id)
    {
        $sequence_steps = EmailSequencesStep::where('record_status', 1)
            ->where('sequences_id', $seq_id)
            ->orderByRaw("FIELD(wait_for, 'days', 'weeks', 'months', 'years')")
            ->get();


        foreach ($sequence_steps as $stp) {
            $send_at = Carbon::now();
            $duration = (float) $stp->wait_for_duration;
            switch ($stp->wait_for) {
                case 'days':
                    $send_at->addDays($duration);
                    break;
                case 'weeks':
                    $send_at->addDays($duration * 7);
                    break;
                case 'months':
                    $wholeMonths = floor($duration);
                    $fractionMonths = $duration - $wholeMonths;

                    if ($wholeMonths > 0) {
                        $send_at->addMonths($wholeMonths);
                    }
                    if ($fractionMonths > 0) {
                        $send_at->addDays($fractionMonths * 30);
                    }
                    break;
                case 'years':
                    $wholeYears = floor($duration);
                    $fractionYears = $duration - $wholeYears;

                    if ($wholeYears > 0) {
                        $send_at->addYears($wholeYears);
                    }
                    if ($fractionYears > 0) {
                        $send_at->addDays($fractionYears * 365);
                    }
                    break;
            }
            EmailSequencesScheduledStep::create([
                'scheduled_id' => $schedule_id,
                'sequences_steps_id' => $stp->id, 
                'step_order' => $stp->step_order ?? 1, 
                'execution_date' => $send_at->toDateString(),
                'execution_time' => $stp->execution_time,                
                'created_by' => auth()->id() ?? null,
                'created_ip' => request()->ip(),
            ]);
        }
    }
}
