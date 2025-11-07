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
use App\Models\Tenant\Opportunity;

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
            ->orderByRaw('step_order ASC')
            ->orderByRaw("FIELD(wait_for, 'Minutes', 'Hours', 'Days')")
            ->get();
        $send_at = Carbon::now('UTC');
        foreach ($sequence_steps as $stp) {
            $duration = (float) $stp->wait_for_duration;
            switch ($stp->wait_for) {
                case 'Minutes':
                    $send_at->addMinutes($duration);
                    break;
                case 'Hours':
                    $totalMinutes = ($duration * 60);
                    $send_at->addMinutes($totalMinutes);
                    break;
                case 'Days':
                case 'Weeks':
                case 'Months':
                case 'Scheduled Days':
                    if ($stp->wait_for === 'Days' || $stp->wait_for === 'Scheduled Days') {
                        $send_at->addDays($duration);
                    } elseif ($stp->wait_for === 'Weeks') {
                        $send_at->addDays($duration * 7);
                    } elseif ($stp->wait_for === 'Months') {
                        $wholeMonths = floor($duration);
                        $fractionMonths = $duration - $wholeMonths;
                        if ($wholeMonths > 0) $send_at->addMonths($wholeMonths);
                        if ($fractionMonths > 0) $send_at->addDays($fractionMonths * 30);
                    }
                    if (!empty($stp->execution_time)) {
                        [$hour, $minute] = explode(':', $stp->execution_time);
                        $send_at->setTime($hour, $minute, 0);
                    }
                    break;
            }
            EmailSequencesScheduledStep::create([
                'scheduled_id'       => $schedule_id,
                'sequences_steps_id' => $stp->id,
                'step_order'         => $stp->step_order ?? 1,
                'execution_datetime' => $send_at->toDateTimeString(),
                'created_by'         => auth()->id() ?? null,
                'created_ip'         => request()->ip(),
            ]);
        }
    }
    private function sendEmail($model, $model_type, $model_id)
    {
        $user = auth()->user();
        $Company = User::where('email', $user->work_email)->first();
        $companydata = (object)['company_name' => $Company->company->name, 'email' => $Company->company->email, 'year' => date('Y')];
        $now = Carbon::now('UTC');
        $cutoffTime = $now->copy()->addMinutes(2);
        $scheduledItems = EmailSequencesScheduled::with([
            'steps' => function ($q) use ($cutoffTime) {
                $q->where('email_sent', false)
                    ->where('execution_datetime', '<=', $cutoffTime);
            },
            'steps.sequenceStep.template'
        ])
            ->where('trigger_for', $model)
            ->where('module_type', $model_type)
            ->where('module_id', $model_id)
            ->whereHas('steps', function ($query) use ($cutoffTime) {
                $query->where('email_sent', false)
                    ->where('execution_datetime', '<=', $cutoffTime);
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
                'content' => $template->html_content,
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
        $now = Carbon::now('UTC');
        $scheduledItems = EmailSequencesScheduled::with(['steps' => function ($q) use ($now) {
            $q->where('email_sent', false)
                ->where('execution_datetime', '<=', $now->copy()->addMinutes(5));
        }, 'steps.sequenceStep.template'])
            ->where('status', 'opened')
            ->whereHas('steps', function ($query) use ($now) {
                $query->where('email_sent', false)
                    ->where('execution_datetime', '<=', $now->copy()->addMinutes(5));
            })
            ->get();
        foreach ($scheduledItems as $data) {
            $pendingSteps = $data->steps
                ->where('steps.email_sent', false);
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
                    'content'    => $template->html_content ?? 'No Content',
                    'from_email' => $sequenceStep->from_email ?? 'noreply@demo-company.com',
                    'from_name'  => $sequenceStep->from_name ?? 'Demo Company',
                    'cc_email'   => $sequenceStep->cc,
                    'bcc_email'  => $sequenceStep->bcc,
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
        $resolveContact = function ($model) {
            if (!$model) return null;

            if ($model->contact_id) {
                return Contact::find($model->contact_id);
            }
            if ($model->opportunity_id) {
                $opportunity = Opportunity::find($model->opportunity_id);
                if ($opportunity && $opportunity->contact_id) {
                    return Contact::find($opportunity->contact_id);
                }
            }
            return null;
        };

        switch ($module_type) {
            case 'Contact':
            case 'Contact Created':
                $contact = Contact::find($module_id);
                break;
            case 'Notes':
            case 'Notes Created':
            case 'Notes Update':
                $contact = $resolveContact(Note::find($module_id));
                break;
            case 'Task':
            case 'Task Created':
                $contact = $resolveContact(\App\Models\Tenant\Task::find($module_id));
                break;
            case 'Appointment':
            case 'Appointment Created':
            case 'Appointment Update':
                $contact = $resolveContact(\App\Models\Tenant\Appointment::find($module_id));
                break;
            default:
                $contact = null;
        }
        if ($contact) {
            return (object)[
                'employee_name' => trim($contact->first_name . ' ' . $contact->last_name),
                'email'         => $contact->email,
            ];
        }

        return null;
    }
    public function formatSequenceSteps(EmailSequence $sequence)
    {
        // Format steps
        $formattedSteps = $sequence->sequencesstep
            ->sortBy('step_order')
            ->map(function ($step) {
                return [
                    'id' => $step->id,
                    'system_type' => $step->system_type,
                    'step_order' => $step->step_order,
                    'content_type' => $step->content_type,
                    'template_type' => $step->template_type,
                    'template_id' => $step->template_id,
                    'sequences_id' => $step->sequences_id,
                    'action_name' => $step->action_name,
                    'from_name' => $step->from_name,
                    'from_email' => $step->from_email,
                    'cc' => $step->cc,
                    'bcc' => $step->bcc,
                    'subject' => $step->subject,
                    'content_tags' => $step->content_tags,
                    'step_type' => $step->step_type,
                    'wait_for' => $step->wait_for,
                    'wait_for_duration' => $step->wait_for_duration,
                    'execution_time' => $step->execution_time,
                    'template' => $step->template,
                ];
            })
            ->values();
        $treeData = [
            'id' => $sequence->id,
            'name' => $sequence->name ?? 'Default Trigger',
            'title' => $sequence->trigger_event ?? 'Default Trigger',
            'sequences' => $formattedSteps,
        ];
        return $treeData;
    }
    public function formatSequencetable($response)
    {
        $sequence = $response['data'];
        $flattened = [];

        foreach ($sequence['schedules'] as $schedule) {
            $contact = $schedule['contact'] ?? null;
            $contactName = $contact
                ? trim(($contact['first_name'] ?? '') . ' ' . ($contact['last_name'] ?? ''))
                : null;
            foreach ($schedule['steps'] as $step) {
                // dd($step);
                $sequenceStep = $step['sequenceStep'] ?? null;
                $template = $sequenceStep['template'] ?? null;
                $flattened[] = [
                    // 'sequence_id'      => $sequence['id'] ?? null,
                    'sequence_name'    => $sequence['name'] ?? null,
                    'module_type'      => $schedule['module_type'] ?? null,
                    'trigger_for'      => $schedule['trigger_for'] ?? null,
                    // 'step_id'          => $step['id'] ?? null,
                    'step_order'       => $step['step_order'] ?? null,
                    'email_sent'       => $step['email_sent'] ?? null,
                    'email_sent_at'       => $step['updated_at'] ?? null,
                    'email_schedule_datetime'   => $step['execution_datetime'] ?? null,
                    'action_name'      => $sequenceStep['action_name'] ?? null,
                    'template_name'    => $template['name'] ?? null,
                    'contact_name'     => $contactName,
                    'contact_email'    => $contact['email'] ?? null,
                ];
            }
        }
        return $flattened;
    }
    public function jsonResponse($data, string $successMessage, string $emptyMessage)
    {
        $records = $data['data'] ?? [];
        $hasData = false;
        if (is_array($records)) {
            $hasData = count($records) > 0;
        } elseif ($records instanceof \Illuminate\Support\Collection) {
            $hasData = $records->isNotEmpty();
        } elseif (!empty($records)) {
            $hasData = true;
        }
        if ($hasData) {
            return response()->json([
                'status' => true,
                'message' => $successMessage,
                'data' => $records,
            ], 200);
        }

        return response()->json([
            'status' => false,
            'message' => $emptyMessage,
            'data' => [],
        ], 404);
    }
}
