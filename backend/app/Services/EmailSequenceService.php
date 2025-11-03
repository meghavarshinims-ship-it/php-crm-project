<?php

namespace App\Services;

use App\Models\Tenant\EmailSequencesScheduled;
use App\Models\Tenant\EmailSequence;
use Carbon\Carbon;
use App\Models\Tenant\EmailSequencesStep;
use App\Models\Tenant\EmailSequencesScheduledStep;
use App\Models\Tenant\Contact;
use Illuminate\Support\Facades\Mail;
use App\Models\User;
use App\Mail\EmployeeSequencesMail;
use App\Models\Tenant\Note;

class EmailSequenceService
{
    public function triggerWelcomeEmails($model, $model_type, $model_id)
    {

        $this->emailsequencesscheduled($model, $model_type, $model_id);
        $this->sendEmail($model, $model_type, $model_id);
    }
    private function emailsequencesscheduled($model, $model_type, $model_id)
    {
        $sequence = EmailSequence::select('id')
            ->active()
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
            $this->updateSequences($seq->id);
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
    private function sendEmail($model, $model_type, $model_id)
    {
        $user = auth()->user();
        $Company = User::where('email', $user->work_email)->first();
        $companydata = (object)['company_name' => $Company->company->name, 'email' => $Company->company->email, 'year' => date('Y')];
        $scheduledItems = EmailSequencesScheduled::with(['steps.sequenceStep.template'])
            ->where('trigger_for', $model)
            ->where('module_type', $model_type)
            ->where('module_id', $model_id)
            ->whereHas('steps.sequenceStep', function ($query) {
                $query->where('email_sent', false);
                $query->whereDate('step_order', 1);
            })
            ->get();
        $employee = $this->getEmployeeData($model, $model_type, $model_id);
        if (!$employee || !$employee->email) {
            return;
        }
        foreach ($scheduledItems as $data) {
            $step = $data->steps
            ->where('sequenceStep.email_sent', false)
            ->where('sequenceStep.step_order', 1)
            ->first();
            if (!$step || !$step->sequenceStep || !$step->sequenceStep->template) continue;
            $sequenceStep = $step->sequenceStep;
            $template = $sequenceStep->template;
            
            $emailData = (object)[
                'subject' => $template->subject,
                'content' => $template->content,
                'from_email' => $sequenceStep->from_email,
                'from_name' => $sequenceStep->from_name,
                'cc_email' => $sequenceStep->cc,
                'bcc_email' => $sequenceStep->bcc,
            ];
            $this->sendEmailToEmployee($companydata, $emailData, $employee);
            $step->update(['email_sent' => true, 'updated_at' => Carbon::now('UTC')]);
            $data->unsetRelation('steps');
            $data->load('steps');
            $totalSteps = $data->steps->count();
            $completedSteps = $data->steps->where('email_sent', true)->count();
            $percentage = $totalSteps > 0 ? ($completedSteps / $totalSteps) * 100 : 0;
            $updateData = ['persentage_of_come' => $percentage];
            $updateData['updated_at'] = Carbon::now('UTC');
            if ($percentage == 100) {
                $updateData['status'] = 'closed';
            }
            $data->update($updateData);
            $this->updateSequences($data->sequences_id);
        }
    }
    private function sendEmailToEmployee($company, $sequenceStep, $employee)
    {        
        $ccEmails = !empty($sequenceStep->cc_email)
            ? array_map('trim', explode(',', $sequenceStep->cc_email))
            : [];
        $bccEmails = !empty($sequenceStep->bcc_email)
            ? array_map('trim', explode(',', $sequenceStep->bcc_email))
            : [];
        $mail = Mail::to($employee->email);
        if (!empty($ccEmails)) {
            $mail->cc(is_array($ccEmails) ? $ccEmails : explode(',', $ccEmails));
        }
        if (!empty($bccEmails)) {
            $mail->bcc(is_array($bccEmails) ? $bccEmails : explode(',', $bccEmails));
        }
        $mail->send(new EmployeeSequencesMail($company, $employee, $sequenceStep));
    }
    private function updateSequences($Sequencesid)
    {
        $sequenceData = EmailSequence::with(['schedules.steps'])->find($Sequencesid);
        $totalStepsCount = 0;
        $activeStepsCount = 0;
        foreach ($sequenceData->schedules as $scheduleItem) {
            $totalStepsCount += $scheduleItem->steps->count();
            $activeStepsCount += $scheduleItem->steps->where('email_sent', false)->count();
        }
        $sequenceData->update([
            'total_enrolled'   => $totalStepsCount,
            'active_enrolled'  => $activeStepsCount,
        ]);
    }
    public function CronsendEmail($companydata)
    {
        $scheduledItems = EmailSequencesScheduled::with(['steps.sequenceStep.template'])
            ->where('status', 'opened')
            ->whereHas('steps.sequenceStep', function ($query) {
                $query->where('email_sent', false)
                    ->whereDate('execution_date', now());
            })
            ->get();
        foreach ($scheduledItems as $data) {
            $pendingSteps = $data->steps
                ->where('sequenceStep.email_sent', false);

            if ($pendingSteps->isEmpty()) {
                continue;
            }
            $employee = $this->getEmployeeData($data->trigger_for, $data->module_type, $data->module_id);
            if (!$employee || !$employee->email) {
                continue;
            }
            foreach ($pendingSteps as $step) {
                $sequenceStep = $step->sequenceStep;
                if (!$sequenceStep || !$sequenceStep->template) {
                    continue;
                }
                $template = $sequenceStep->template;
                $emailData = (object)[
                    'subject'    => $template->subject ?? 'No Subject',
                    'content'    => $template->content ?? 'No Content',
                    'from_email' => $sequenceStep->from_email ?? 'noreply@demo-company.com',
                    'from_name'  => $sequenceStep->from_name ?? 'Demo Company',
                ];
                $this->sendEmailToEmployee($companydata, $emailData, $employee);
                $step->update(['email_sent' => true, 'updated_at' => Carbon::now('UTC')]);
            }
            $data->unsetRelation('steps');
            $data->load('steps');
            $totalSteps = $data->steps->count();
            $completedSteps = $data->steps->where('email_sent', true)->count();
            $percentage = $totalSteps > 0 ? ($completedSteps / $totalSteps) * 100 : 0;
            $updateData = ['persentage_of_come' => $percentage];
            $updateData['updated_at'] = Carbon::now('UTC');
            if ($percentage == 100) {
                $updateData['status'] = 'closed';
            }
            $data->update($updateData);
            $this->updateSequences($data->sequences_id);
        }
    }
    private function getEmployeeData($trigger_for, $module_type, $module_id)
    {
        switch ($module_type) {
            case 'Contact':
            case 'contactCreated':
                $contact = Contact::find($module_id);
                if ($contact) {
                    return (object)[
                        'employee_name'  => trim($contact->first_name . ' ' . $contact->last_name),
                        'email' => $contact->email,
                    ];
                }
                break;
            case 'Notes':
            case 'NotesCreated':
                $note = Note::find($module_id);
                $contact = null;
                if ($note->contact_id) {
                    $contact = Contact::find($note->contact_id);
                }                
                // elseif ($note->opportunity_id) {
                //     $opportunity = Opportunity::find($note->opportunity_id);
                //     if ($opportunity && $opportunity->contact_id) {
                //         $contact = Contact::find($opportunity->contact_id);
                //     }
                // }
                if ($contact) {
                    return (object)[
                        'employee_name'  => trim($contact->first_name . ' ' . $contact->last_name),
                        'email' => $contact->email,
                    ];
                }
                break;
            default:
                return null;
        }

        return null;
    }
}
