<?php

namespace App\Services;

use App\Models\Tenant\EmailSequencesScheduled;
use App\Models\Tenant\EmailSequence;
use Carbon\Carbon;
use App\Models\Tenant\EmailSequencesStep;
use App\Models\Tenant\EmailSequencesScheduledStep;
use App\Models\Tenant\Contact;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use App\Mail\EmployeeSequencesMail;
use App\Models\Tenant\Note;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Task;
use App\Models\Tenant\CalendarAppointment;
use App\Helpers\DynamicTranslator;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\Employee;
use OwenIt\Auditing\Models\Audit;
use App\Http\Resources\TagResource;
use App\Enums\SequenceTemplateTags as Tags;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Storage;



use Exception;

class EmailSequenceService
{

    protected $employeeId;
    public function triggerWelcomeEmails($model, $model_type, $model_id)
    {
        try {
            $contact = $this->getEmployeeDatas($model_type, $model_id);
            $tenantDb = \Illuminate\Support\Facades\DB::connection('tenant')->getDatabaseName();

            if (($contact->dnd_mail == 1 && $contact->dnd_sms == 1 && $contact->dnd_whatsapp == 1) || (!Auth::check() && empty($tenantDb))) {
                Log::info('Email sequence skipped for ' . $model_type . ' ' . $model_id . ' due to DND mail or no tenant database');
                return;
            }

            $this->emailsequencesscheduled($model, $model_type, $model_id);
            $this->sendEmail($model, $model_type, $model_id);
            if ($model === 'Contact Created') {
                $contactModel = Contact::with('tags')->find($model_id);
                if ($contactModel && $contactModel->tags->isNotEmpty()) {
                    Log::info('Auto-triggering Add Contact Tag sequence on Contact Created', [
                        'contact_id' => $model_id,
                        'tag_count'  => $contactModel->tags->count(),
                    ]);
                    $this->emailsequencesscheduled('Add Contact Tag', $model_type, $model_id);
                    $this->sendEmail('Add Contact Tag', $model_type, $model_id);
                }
            }
        } catch (\Exception $e) {
            Log::error('Error triggering welcome emails: ' . $e->getMessage());
        }
    }
    public function triggerEmailscampain()
    {
        try {
            $sequences = EmailSequence::select('id')
                ->active()
                ->where('publish_at', 1)
                ->where('status', 'Active')
                ->where('trigger_event', 'Email Campaign')
                ->get();

            if ($sequences->isEmpty()) {
                return;
            }

            foreach ($sequences as $seq) {
                // Get all steps with content_setting for this sequence
                $sequence_steps = EmailSequencesStep::where('record_status', 1)
                    ->where(function ($q) {
                        $q->whereNull('EmailSequencesStep_id')
                            ->orWhere('EmailSequencesStep_id', 0);
                    })
                    ->whereNull('reply')
                    ->where('sequences_id', $seq->id)
                    ->whereNotNull('content_setting')
                    ->get();
                if ($sequence_steps->isEmpty()) {
                    continue;
                }

                // Collect all unique contact IDs from steps
                $contactIds = [];
                foreach ($sequence_steps as $stp) {
                    $cs = $stp->content_setting;
                    if (!empty($cs['content_id']) && is_array($cs['content_id'])) {
                        $contactIds = array_merge($contactIds, $cs['content_id']);
                    }
                }
                $contactIds = array_unique($contactIds);

                foreach ($contactIds as $contactId) {
                    $contact = Contact::find($contactId);
                    if (!$contact || ($contact->dnd_mail == 1 && $contact->dnd_sms == 1 && $contact->dnd_whatsapp == 1)) {
                        continue;
                    }

                    // 3. Trigger scheduling
                    Log::info("Cron triggering Email Campaign for Contact: {$contactId} in Sequence: {$seq->id}");
                    $this->emailsequencesscheduled('Email Campaign', 'Contacts', $contactId);
                    $seq->update([
                        'status' => 'Completed',
                    ]);
                }
            }
        } catch (\Exception $e) {
            Log::error('Error in triggerEmailscampain cron: ' . $e->getMessage());
        }
    }

    private function emailsequencesscheduled($model, $model_type, $model_id, $baseDate = null)
    {
        $sequence = EmailSequence::select('id')
            ->active()->where('publish_at', 1)
            ->where('trigger_event', $model)

            ->get();
        if ($sequence->isEmpty()) {
            return;
        }
        foreach ($sequence as $seq) {
            $schedule = EmailSequencesScheduled::create([
                'trigger_for' => $model,
                'module_type' => $model_type,
                'module_id' => $model_id,
                'sequences_id' => $seq->id,
                'status' => 'opened',
                'persentage_of_come' => 0,
                'created_by' => Auth::id() ?? null,
                'created_ip' => request()->ip(),
            ]);
            if (in_array($model, ['Birthday Reminder'])) {
                $this->scheduleEmailStepReverse($seq->id, $schedule->id, $seq, $baseDate);
            } else {
                $this->scheduleEmailStep($seq->id, $schedule->id, $seq, $model, $model_type, $model_id);
            }

            $this->updateSequences($seq->id);
        }
        if ($model == 'Task Created') {
            $this->taskReminderEmailSequnce('Task Reminder', $model_type, $model_id);
        }
    }
    private function scheduleEmailStep($seq_id, $schedule_id, $seq, $model, $model_type, $model_id)
    {
        $sequence_steps = EmailSequencesStep::where('record_status', 1)
            ->where('sequences_id', $seq_id)
            ->where(function ($q) {
                $q->whereNull('EmailSequencesStep_id')
                    ->orWhere('EmailSequencesStep_id', 0);
            })
            ->whereNull('reply')
            ->with([
                'tags'
            ])
            ->orderByRaw('step_order ASC')
            ->orderByRaw("FIELD(wait_for, 'Minutes', 'Hours', 'Days')")
            ->get();

        // ✅ No active steps for this sequence — nothing to schedule
        if ($sequence_steps->isEmpty()) {
            return;
        }

        // Fetch contact data to check tags
        $contactModel = $this->getEmployeeDatas($model_type, $model_id);
        $contactTagIds = [];
        if ($contactModel) {
            $contactTagIds = $contactModel->tags->pluck('id')->toArray();
        }

        $send_at = Carbon::now('UTC');
        foreach ($sequence_steps as $stp) {
            if (in_array($model, ['Contact Created', 'Add Contact Tag', 'Contact Updated']) && $stp->tags->isNotEmpty()) {
                $stepTagIds = $stp->tags->pluck('id')->toArray();
                if (empty(array_intersect($stepTagIds, $contactTagIds))) {
                    continue; // Contact doesn't have any of the required tags for this step
                }
            }

            if (!empty($stp->content_setting) && $model == 'Email Campaign') {
                $cs = $stp->content_setting;

                // If content_id list is provided, only schedule for those specific IDs
                if (!empty($cs['content_id']) && is_array($cs['content_id'])) {
                    if (!in_array($model_id, $cs['content_id'])) {
                        Log::info('Sequence step skipped: ID mismatch in content_setting', [
                            'step_id'      => $stp->id,
                            'model_id'    => $model_id,
                            'allowed_ids' => $cs['content_id']
                        ]);
                        continue;
                    }
                }
            }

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
                    $send_at->addDays($duration);
                    if (!empty($stp->execution_time)) {
                        [$hour, $minute] = explode(':', $stp->execution_time);
                        $send_at->addHours((int) $hour)->addMinutes((int) $minute);
                    }
                    break;
            }
            $daysOfWeek = [
                0 => $seq->include_sunday ?? false,
                1 => $seq->include_monday ?? false,
                2 => $seq->include_tuesday ?? false,
                3 => $seq->include_wednesday ?? false,
                4 => $seq->include_thursday ?? false,
                5 => $seq->include_friday ?? false,
                6 => $seq->include_saturday ?? false,
            ];
            if (in_array(true, $daysOfWeek, true) && $seq->specific_time == 1) {
                while (!$daysOfWeek[$send_at->dayOfWeek]) {
                    $send_at->addDay();
                }
            }
            if (!empty($sequence->start_time) && !empty($sequence->end_time) && $seq->specific_time == 1) {
                if (!empty($stp->start_time) && !empty($stp->end_time)) {
                    $start = Carbon::parse($seq->start_time, 'UTC');
                    $end = Carbon::parse($seq->end_time, 'UTC');
                    if ($send_at->format('H:i') < $start->format('H:i')) {
                        $send_at->setTimeFrom($start);
                    } elseif ($send_at->format('H:i') > $end->format('H:i')) {
                        $send_at->addDay()->setTimeFrom($start);
                        while (!$daysOfWeek[$send_at->dayOfWeek]) {
                            $send_at->addDay();
                        }
                    }
                }
            }
            $send_at->setTimezone('UTC');

            // ✅ Set type: First step is 'direct', others are 'reply'
            $type = ($stp->step_order == 1) ? 'direct' : 'reply';

            EmailSequencesScheduledStep::create([
                'scheduled_id'       => $schedule_id,
                'sequences_steps_id' => $stp->id,
                'step_order'         => $stp->step_order ?? 1,
                'execution_datetime' => $send_at->toDateTimeString(),
                'type'               => $type,
                'created_by'         => Auth::id() ?? null,
                'created_ip'         => request()->ip(),
            ]);
        }
    }
    private function sendEmail($model, $model_type, $model_id)
    {
        if (Auth::check()) {
            $user = Auth::user();
            $Company = User::where('email', $user->work_email)->first();
            $companydata = (object)[
                'company_name' => $Company->company->name ?? 'CRM',
                'email' => $Company->company->email ?? 'noreply@crm.com',
                'year' => date('Y')
            ];
        } else {
            $tenantDb = \Illuminate\Support\Facades\DB::connection('tenant')->getDatabaseName();
            $companyRecord = \App\Models\Company::where('database_name', $tenantDb)->first();
            if ($companyRecord) {
                $companydata = (object)[
                    'company_name' => $companyRecord->name,
                    'email' => $companyRecord->email,
                    'year' => date('Y')
                ];
            }
        }
        // dd($companydata);
        if (empty($companydata)) {
            return false;
        }

        $now = Carbon::now('UTC');
        $cutoffTime = $now->copy()->addMinutes(2);
        $scheduledItems = EmailSequencesScheduled::with([
            'steps' => function ($q) use ($cutoffTime) {
                $q->where('email_sent', 0)
                    ->where('execution_datetime', '<=', $cutoffTime);
            },
            'steps.sequenceStep.template',
            'steps.sequenceStep.whatsappTemplate',
        ])
            ->where('trigger_for', $model)
            ->where('module_type', $model_type)
            ->where('module_id', $model_id)
            ->whereHas('steps', function ($query) use ($cutoffTime) {
                $query->where('email_sent', 0)
                    ->where('execution_datetime', '<=', $cutoffTime);
            })
            ->get();
        $employee = $this->getEmployeeData($model, $model_type, $model_id);
        if (!$employee || (empty($employee->toemail_sequence) && empty($employee->to_phone))) {
            foreach ($scheduledItems as $data) {
                $step = $data->steps
                    ->where('email_sent', 0)
                    ->where('step_order', 1)
                    ->first();
                if ($step) {
                    $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                }
                $data->unsetRelation('steps');
                $data->load('steps');
                $totalSteps = $data->steps->count();
                $completedSteps = $data->steps->where('email_sent', true)->count();
                $percentage = $totalSteps > 0 ? ($completedSteps / $totalSteps) * 100 : 0;
                $updateData = ['persentage_of_come' => $percentage];
                $updateData['status'] = 'closed';
                $updateData['updated_at'] = Carbon::now('UTC');
                $data->update($updateData);
                $this->updateSequences($data->sequences_id);
            }
            return;
        }
        foreach ($scheduledItems as $data) {
            $step = $data->steps
                ->where('email_sent', 0)
                ->where('step_order', 1)
                ->first();
            if (!$step || !$step->sequenceStep) {
                continue;
            }


            // --- Sent Limit Check & Sender Selection ---
            $sender = $this->pickAvailableSender($step->sequenceStep);

            if (!$sender) {
                // If all senders reached their limit, skip for now.
                // The cron will pick it up tomorrow or when another sender is free.
                continue;
            }

            if ($step->sequenceStep->template) {
                if (empty($employee->toemail_sequence)) {
                    $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                } elseif ($employee->dnd_mail == 0 && $employee->record_status == 1) {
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
                    // dd($emailData);
                    try {
                        $emailLog = $this->sendEmailToEmployee($companydata, $emailData, $employee, $sender['email']);
                        if ($emailLog && $emailLog->status == EmailLog::STATUS_SENT) {
                            $step->update([
                                'email_sent' => 1,
                                'message_id' => $emailLog->message_id,
                                'email_log_id' => $emailLog->id,
                                'updated_at' => Carbon::now('UTC')
                            ]);

                            // ✅ Update contact last contacted date
                            $employee->update(['last_contacted_at' => Carbon::now('UTC')]);

                            // Log the email send event
                            $this->createAuditLog($employee, 'automation email', [], [
                                'sequence_step_id' => $step->id,
                                'template_id' => $template->id,
                                'sender_email' => $sender['email'],
                                'sent_at' => now(),
                            ], $step->created_by);
                            Log::info('Immediate sequence email sent successfully', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null, 'sender' => $sender['email']]);
                        } else {
                            $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                        }
                    } catch (\Exception $e) {
                        Log::error('SendEmailToEmployee Error: ' . $e->getMessage());
                        $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                    }
                } else {
                    $step->update(['email_sent' => 4, 'updated_at' => Carbon::now('UTC')]);
                }
            } elseif ($step->sequenceStep->whatsappTemplate) {
                if (empty($employee->to_phone)) {
                    $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                } elseif ($employee->dnd_whatsapp == 0 && $employee->record_status == 1) {
                    $whatsappTemplate = $step->sequenceStep->whatsappTemplate;
                    $whatsapplog = $this->whatappmessagesent($employee->contact_id, $whatsappTemplate->id, $employee->to_phone, $employee->user_type);
                    if ($whatsapplog && $whatsapplog->status == 'sent') {
                        Log::info('Immediate sequence whatsapp sent successfully', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                        $step->update([
                            'email_sent' => 1,
                            'message_id' => $whatsapplog->message_id ?? null,
                            'email_log_id' => $whatsapplog->id,
                            'updated_at' => Carbon::now('UTC')
                        ]);
                    } else {
                        Log::error('Immediate sequence whatsapp sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                        $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                    }
                } else {
                    Log::error('Cron sequence whatsapp sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                    $step->update(['email_sent' => 4, 'updated_at' => Carbon::now('UTC')]);
                }
            } elseif ($step->sequenceStep->content) {
                if (empty($employee->to_phone)) {
                    $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                } elseif ($employee->dnd_sms == 0 && $employee->record_status == 1) {
                    $content = $step->sequenceStep->content;
                    $smslog = $this->sentsms($employee->contact_id, $content, $employee->to_phone, $employee->user_type, $employee, $companydata);
                    if ($smslog && $smslog->status == 'sent') {
                        Log::info('Immediate sequence sms sent successfully', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                        $step->update([
                            'email_sent' => 1,
                            'message_id' => $smslog->message_id ?? null,
                            'email_log_id' => $smslog->id,
                            'updated_at' => Carbon::now('UTC')
                        ]);
                    } else {
                        Log::error('Immediate sequence sms sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                        $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                    }
                } else {
                    Log::error('Cron sequence sms sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                    $step->update(['email_sent' => 4, 'updated_at' => Carbon::now('UTC')]);
                }
            }
            $data->unsetRelation('steps');
            $data->load('steps');
            $totalSteps = $data->steps->count();
            $completedSteps = $data->steps->where('email_sent', 1)->count();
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
    private function sendEmailToEmployee($company, $sequenceStep, $employee, $fromEmail = null)
    {
        $ccEmails = !empty($sequenceStep->cc_email)
            ? array_map('trim', explode(',', $sequenceStep->cc_email))
            : [];
        if (!empty($employee->ccemail_sequence)) {
            $ccFromEmployee = array_map('trim', explode(',', $employee->ccemail_sequence));
            $ccEmails = array_merge($ccEmails, $ccFromEmployee);
        }
        $bccEmails = !empty($sequenceStep->bcc_email)
            ? array_map('trim', explode(',', $sequenceStep->bcc_email))
            : [];
        if (!empty($employee->bccemail_sequence)) {
            $bccFromEmployee = array_map('trim', explode(',', $employee->bccemail_sequence));
            $bccEmails = array_merge($bccEmails, $bccFromEmployee);
        }

        // --- Placeholder Replacement (Tags) ---
        $subject = $sequenceStep->subject ?? 'No Subject';
        $content = $sequenceStep->content ?? 'No Content';
        $companyData = $company ?? (object)[];

        $replacements = $this->getTemplateReplacements($employee, $companyData);

        $subject = str_replace(array_keys($replacements), array_values($replacements), $subject);
        $content = str_replace(array_keys($replacements), array_values($replacements), $content);

        $tomail = $employee->toemail_sequence;

        // 1. Create the EmailLog record to track the send (Always log for history)
        $emailLog = EmailLog::create([
            'contact_id'  => $employee->contact_id,
            'subject'     => $subject,
            'body'        => $content,
            'from_email'  => $fromEmail,
            'from_name'   => $sequenceStep->from_name,
            'to_email'    => $tomail,
            'cc'          => !empty($ccEmails) ? $ccEmails : null,
            'bcc'         => !empty($bccEmails) ? $bccEmails : null,
            'status'      => 'PENDING',
            'created_by'  => $employee->contact_id ?? 0,
        ]);


        // 3. Send via Integration (Gmail/Outlook/SMTP)
        // This will now use either the specified account or default integration/system fallbacks
        return $this->sendViaIntegration($emailLog, $fromEmail);
    }
    private function sendViaIntegration(EmailLog $emailLog, $fromEmail)
    {
        $providerUsed = 'system';
        $mailSent     = false;

        if (!empty($fromEmail)) {
            $checkIntegration = Integration::whereIn('account_identifier', ['email', 'imap_smtp'])
                ->where('connected_account', $fromEmail)
                ->first();

            if ($checkIntegration) {
                if (preg_match('/^outlook(?:-\d+)?$/', $checkIntegration->provider)) {
                    $result = $this->sendViaOutlookIntegration($emailLog, $fromEmail, $checkIntegration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $checkIntegration->provider;
                        EmailLog::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'references' => $result['references'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                            'mail_user_id' => $result['mail_user_id'] ?? null,
                            'connected_email' => $fromEmail,
                        ]);
                        EmailLog::enableAuditing();
                    }
                } else if (preg_match('/^gmail(?:-\d+)?$/', $checkIntegration->provider)) {
                    $result = $this->sendViaGmailIntegration($emailLog, $fromEmail, $checkIntegration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $checkIntegration->provider;
                        EmailLog::disableAuditing();
                        $emailLog->update([
                            'message_id' => $result['message_id'] ?? null,
                            'thread_id'  => $result['thread_id'] ?? null,
                            'connected_email' => $fromEmail,
                        ]);
                        EmailLog::enableAuditing();
                    }
                } else if ($checkIntegration->provider === 'imap_smtp') {
                    $result = $this->sendViaCustomSmtpIntegration($emailLog, $fromEmail, $checkIntegration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = 'imap_smtp';
                        $emailLog->update(['connected_email' => $fromEmail]);
                    }
                }
            }
        }

        // Fallback to System SMTP
        if (!$mailSent) {
            $replyToEmail = config('mail.from.address');
            $cc  = is_string($emailLog->cc)  ? json_decode($emailLog->cc, true)  : $emailLog->cc;
            $bcc = is_string($emailLog->bcc) ? json_decode($emailLog->bcc, true) : $emailLog->bcc;

            Mail::to($emailLog->to_email)
                ->cc($cc ?? [])
                ->bcc($bcc ?? [])
                ->send(new \App\Mail\EmailMailable($emailLog, $replyToEmail));

            $providerUsed = 'system';
        }

        $emailLog->update([
            'sent_at'  => now(),
            'status'   => 'SENT',
            'provider' => $providerUsed,
        ]);

        return $emailLog;
    }
    private function sendViaOutlookIntegration(EmailLog $emailLog, $fromEmail, $integration)
    {
        try {
            $config = json_decode($integration->value, true);
            $accessToken = $config['access_token'];

            $payload = [
                'message' => [
                    'subject' => $emailLog->subject,
                    'body' => [
                        'contentType' => 'HTML',
                        'content' => $emailLog->body,
                    ],
                    'toRecipients' => [
                        ['emailAddress' => ['address' => $emailLog->to_email]],
                    ],
                    'ccRecipients' => collect($emailLog->cc ?? [])->map(fn($e) => ['emailAddress' => ['address' => $e]])->toArray(),
                    'bccRecipients' => collect($emailLog->bcc ?? [])->map(fn($e) => ['emailAddress' => ['address' => $e]])->toArray(),
                ],
                'saveToSentItems' => true,
            ];

            $response = Http::withToken($accessToken)->post("https://graph.microsoft.com/v1.0/me/sendMail", $payload);

            if ($response->status() === 401) {
                $accessToken = $this->refreshOutlookToken($integration);
                $response = Http::withToken($accessToken)->post("https://graph.microsoft.com/v1.0/me/sendMail", $payload);
            }

            if ($response->successful()) {
                usleep(500000);
                $sentMsg = Http::withToken($accessToken)->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")->json();
                $msg = $sentMsg['value'][0] ?? null;

                return [
                    'success' => true,
                    'message_id' => $msg['internetMessageId'] ?? null,
                    'references' => $msg['id'] ?? null,
                    'thread_id' => $msg['conversationId'] ?? null,
                    'mail_user_id' => $msg['id'] ?? null,
                ];
            }
            return ['success' => false];
        } catch (\Exception $e) {
            Log::error("Sequence Outlook Send Error: " . $e->getMessage());
            return ['success' => false];
        }
    }

    private function sendViaGmailIntegration(EmailLog $emailLog, $fromEmail, $integration)
    {
        try {
            $accessToken = $this->refreshGmailToken($integration);
            $subject = $this->encodeSubject($emailLog->subject);

            $boundary = uniqid("np", true);
            $rawMessage = "From: {$fromEmail}\r\n";
            $rawMessage .= "To: {$emailLog->to_email}\r\n";
            $rawMessage .= "Subject: {$subject}\r\n";
            $rawMessage .= "MIME-Version: 1.0\r\n";
            $rawMessage .= "Content-Type: text/html; charset=utf-8\r\n\r\n";
            $rawMessage .= $emailLog->body;

            $raw = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($rawMessage));

            $response = Http::withToken($accessToken)->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", ['raw' => $raw]);

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'success' => true,
                    'message_id' => $data['id'],
                    'thread_id' => $data['threadId']
                ];
            }
            return ['success' => false];
        } catch (\Exception $e) {
            Log::error("Sequence Gmail Send Error: " . $e->getMessage());
            return ['success' => false];
        }
    }

    private function sendViaCustomSmtpIntegration(EmailLog $emailLog, $fromEmail, $integration)
    {
        try {
            $config = json_decode($integration->value, true);
            Config::set([
                'mail.mailers.sequence_smtp' => [
                    'transport' => 'smtp',
                    'host' => $config['mail_host'],
                    'port' => $config['mail_port'],
                    'encryption' => ($config['mail_encryption'] === 'none') ? null : $config['mail_encryption'],
                    'username' => $config['mail_username'],
                    'password' => $config['mail_password'],
                ],
            ]);

            Mail::mailer('sequence_smtp')->to($emailLog->to_email)
                ->cc($emailLog->cc ?? [])
                ->bcc($emailLog->bcc ?? [])
                ->send(new \App\Mail\EmailMailable($emailLog, $fromEmail));

            return ['success' => true];
        } catch (\Exception $e) {
            Log::error("Sequence SMTP Send Error: " . $e->getMessage());
            return ['success' => false];
        }
    }

    private function refreshOutlookToken($integration)
    {
        $config = json_decode($integration->value, true);
        $response = Http::asForm()->post(config('services.microsoft.authority') . '/oauth2/v2.0/token', [
            'client_id' => config('services.microsoft.client_id'),
            'client_secret' => config('services.microsoft.client_secret'),
            'grant_type' => 'refresh_token',
            'refresh_token' => $config['refresh_token'],
        ]);

        if ($response->successful()) {
            $data = $response->json();
            $config['access_token'] = $data['access_token'];
            if (isset($data['refresh_token'])) $config['refresh_token'] = $data['refresh_token'];
            $integration->update(['value' => json_encode($config)]);
            return $config['access_token'];
        }
        throw new \Exception("Outlook Token Refresh Failed");
    }

    private function refreshGmailToken($integration)
    {
        $refreshToken = null;
        if ($integration->key === 'refresh_token') {
            $refreshToken = $integration->value;
        } else {
            $refreshRow = Integration::where('master_id', $integration->master_id)
                ->where('connected_account', $integration->connected_account)
                ->where('key', 'refresh_token')
                ->first();
            $refreshToken = $refreshRow ? $refreshRow->value : $integration->value;
        }

        $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'client_id' => env("GOOGLE_EMAIL_CLIENT_ID"),
            'client_secret' => env("GOOGLE_EMAIL_CLIENT_SECRET"),
            'refresh_token' => $refreshToken,
            'grant_type' => 'refresh_token',
        ]);

        if ($response->successful()) {
            return $response->json()['access_token'];
        }
        throw new \Exception("Gmail Token Refresh Failed");
    }

    private function encodeSubject($subject)
    {
        return "=?UTF-8?B?" . base64_encode($subject) . "?=";
    }
    private function pickAvailableSender($sequenceStep)
    {
        $settings = $sequenceStep->email_settings; // Cast as array in Model

        if (empty($settings) || !is_array($settings)) {
            // Fallback to legacy fields if JSON is empty
            $email = $sequenceStep->from_email;
            $limit = $sequenceStep->sent_limit ?? 0;

            if (empty($email)) return null;

            if ($this->checkLimitForEmail($email, $limit)) {
                return ['email' => $email, 'limit' => $limit];
            }
            return null;
        }

        // Filter and rotate through authorized settings
        foreach ($settings as $setting) {
            $email = $setting['email'] ?? null;
            $limit = (int)($setting['limit'] ?? 0);

            if (!$email) continue;

            if ($this->checkLimitForEmail($email, $limit)) {
                return $setting;
            }
        }

        return null;
    }

    private function checkLimitForEmail($email, $limit)
    {
        if ($limit <= 0) return true; // Unlimited

        $sentToday = EmailLog::where('connected_email', $email)
            ->whereDate('sent_at', Carbon::today('UTC'))
            ->count();

        return $sentToday < $limit;
    }
    private function updateSequences($Sequencesid)
    {
        $sequenceData = EmailSequence::with(['schedules.steps'])->find($Sequencesid);
        $totalStepsCount = 0;
        $activeStepsCount = 0;
        $sendercount = 0;
        foreach ($sequenceData->schedules as $scheduleItem) {
            $totalStepsCount += $scheduleItem->steps->count();
            $activeStepsCount += $scheduleItem->steps->where('email_sent', 0)->count();
            $sendercount += $scheduleItem->steps->where('email_sent', 1)->count();
        }
        $sequenceData->update([
            'total_enrolled'   => $totalStepsCount,
            'active_enrolled'  => $activeStepsCount,
            'emails_delivered' => $sendercount,
        ]);
    }
    public function CronsendEmail($companydata)
    {
        $this->triggerEmailscampain();
        $now = Carbon::now('UTC');
        $scheduledItems = EmailSequencesScheduled::with([
            'steps' => function ($q) use ($now) {
                $q->where('email_sent', 0)
                    ->where('record_status', 1)
                    ->where('execution_datetime', '<=', $now->copy()->addMinutes(5))
                    ->orderBy('id', 'asc')
                    ->with([
                        'sequenceStep.sequence',  // load the parent sequence
                        'sequenceStep.template',   // load the template
                        'sequenceStep.whatsappTemplate'   // load the whatsapp template
                    ]);
            }
        ])
            ->where('status', 'opened')
            ->whereHas('sequence', function ($query) {
                $query->where('record_status', 1);
                if (\Illuminate\Support\Facades\Schema::connection('tenant')->hasColumn('email_sequences', 'publish_at')) {
                    $query->where('publish_at', 1);
                }
            })
            ->whereHas('steps', function ($query) use ($now) {
                $query->where('email_sent', 0)
                    ->where('record_status', 1)
                    ->where('execution_datetime', '<=', $now->copy()->addMinutes(5));
            })
            ->get();
        foreach ($scheduledItems as $data) {
            $pendingSteps = $data->steps
                ->where('email_sent', 0)
                ->where('record_status', 1);
            if ($pendingSteps->isEmpty()) {
                continue;
            }
            $employee = $this->getEmployeeData($data->trigger_for, $data->module_type, $data->module_id);
            if (!$employee || (empty($employee->toemail_sequence) && empty($employee->to_phone))) {
                foreach ($pendingSteps as $step) {
                    $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                }
                $data->unsetRelation('steps');
                $data->load('steps');
                $totalSteps = $data->steps->count();
                $completedSteps = $data->steps->where('email_sent', true)->count();
                $percentage = $totalSteps > 0 ? ($completedSteps / $totalSteps) * 100 : 0;
                $updateData = ['persentage_of_come' => $percentage];
                $updateData['status'] = 'closed';
                $updateData['updated_at'] = Carbon::now('UTC');
                $data->update($updateData);
                $this->updateSequences($data->sequences_id);
                Log::info('Email Sequence Service: No valid contact information found for sequence ' . $data->sequences_id . ' and step ' . $step->id . ' and employee ' . $data->module_id);
                continue;
            }
            foreach ($pendingSteps as $step) {
                $sequenceStep = $step->sequenceStep;
                if (!$step || !$sequenceStep) {
                    continue;
                }

                // --- Sent Limit Check & Sender Selection ---
                $sender = $this->pickAvailableSender($sequenceStep);

                if (!$sender) {
                    continue;
                }

                if ($step->sequenceStep && $step->sequenceStep->template) {
                    if (empty($employee->toemail_sequence)) {
                        $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                        continue;
                    }
                    $template = $sequenceStep->template;
                    $emailData = (object)[
                        'subject'    => $template->subject ?? 'No Subject',
                        'content'    => $template->html_content ?? 'No Content',
                        'from_email' => $sender['email'],
                        'from_name'  => $sequenceStep->from_name ?? 'Demo Company',
                        'cc_email'   => $sequenceStep->cc,
                        'bcc_email'  => $sequenceStep->bcc,
                    ];
                    if ($employee->dnd_mail == 0 && $employee->record_status == 1) {
                        try {
                            $emailLog = $this->sendEmailToEmployee($companydata, $emailData, $employee, $sender['email']);
                            if ($emailLog && $emailLog->status == EmailLog::STATUS_SENT) {
                                $step->update([
                                    'email_sent' => 1,
                                    'message_id' => $emailLog->message_id,
                                    'email_log_id' => $emailLog->id,
                                    'updated_at' => Carbon::now('UTC')
                                ]);

                                // ✅ Update contact last contacted date
                                // $employee->update(['last_contacted_at' => Carbon::now('UTC')]);

                                // Log the cron-triggered send
                                $this->createAuditLog($employee, 'automation email', [], [
                                    'step_id' => $step->id,
                                    'sender_email' => $sender['email'],
                                    'cron_run_at' => now(),
                                ], $step->created_by);
                                Log::info('Cron sequence email sent successfully', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null, 'sender' => $sender['email']]);
                            } else {
                                $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                            }
                        } catch (\Exception $e) {
                            Log::error('SendEmailToEmployee Error: ' . $e->getMessage());
                            $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                        }
                    } else {
                        $step->update(['email_sent' => 4, 'updated_at' => Carbon::now('UTC')]);
                    }
                } elseif ($step->sequenceStep->whatsappTemplate) {
                    if (empty($employee->to_phone)) {
                        $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                        continue;
                    }
                    if ($employee->dnd_whatsapp == 0 && $employee->record_status == 1) {
                        $whatsappTemplate = $step->sequenceStep->whatsappTemplate;
                        $whatsapplog = $this->whatappmessagesent($employee->contact_id, $whatsappTemplate->id, $employee->to_phone, $employee->user_type);
                        if ($whatsapplog && $whatsapplog->status == 'sent') {
                            Log::info('Cron sequence whatsapp sent successfully', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                            $step->update([
                                'email_sent' => 1,
                                'message_id' => $whatsapplog->message_id ?? null,
                                'email_log_id' => $whatsapplog->id,
                                'updated_at' => Carbon::now('UTC')
                            ]);
                        } else {
                            Log::error('Cron sequence whatsapp sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                            $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                        }
                    } else {
                        Log::error('Cron sequence whatsapp sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                        $step->update(['email_sent' => 4, 'updated_at' => Carbon::now('UTC')]);
                    }
                } elseif ($step->sequenceStep->content) {
                    if (empty($employee->to_phone)) {
                        $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                        continue;
                    }
                    if ($employee->dnd_sms == 0 && $employee->record_status == 1) {
                        $content = $step->sequenceStep->content;
                        $smslog = $this->sentsms($employee->contact_id, $content, $employee->to_phone, $employee->user_type, $employee, $companydata);
                        if ($smslog && $smslog->status == 'sent') {
                            Log::info('Cron sequence sms sent successfully', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                            $step->update([
                                'email_sent' => 1,
                                'message_id' => $smslog->message_id ?? null,
                                'email_log_id' => $smslog->id,
                                'updated_at' => Carbon::now('UTC')
                            ]);
                        } else {
                            Log::error('Cron sequence sms sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                            $step->update(['email_sent' => 2, 'updated_at' => Carbon::now('UTC')]);
                        }
                    } else {
                        Log::error('Cron sequence sms sending failed', ['step_id' => $step->id, 'contact_id' => $employee->contact_id ?? null]);
                        $step->update(['email_sent' => 4, 'updated_at' => Carbon::now('UTC')]);
                    }
                }
            }
            $data->unsetRelation('steps');
            $data->load('steps');
            $totalSteps = $data->steps->count();
            $completedSteps = $data->steps->where('email_sent', 1)->count();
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

    private function isDailyLimitReached($schedule, $step)
    {
        return $this->pickAvailableSender($step->sequenceStep) === null;
    }

    private function getEmployeeData($trigger_for, $module_type, $module_id)
    {
        $contact = $this->getEmployeeDatas($trigger_for, $module_id);
        if ($contact) {
            $contactDetails = (object)[
                'contact_id'    => $contact->id,
                'employee_name'  => trim($contact->first_name . ' ' . $contact->last_name),
                'email'          => $contact->email,
                'source'         => $contact->source,
                'tag'            => $contact->tags->pluck('name')->implode(', '),
                'project_budget' => $contact->home_budget,
                'job_title'      => $contact->job_title,
                'facebook_url'   => $contact->facebook_url,
                'instagram_url'  => $contact->instagram_url,
                'linkedin_url'   => $contact->linkedin_url,
                'dnd_mail'    => $contact->dnd_mail,
                'dnd_sms'     => $contact->dnd_sms ?? 0,
                'dnd_whatsapp' => $contact->dnd_whatsapp ?? 0,
                'record_status'   => $contact->record_status,
                'toemail_sequence'   => $contact->toemail_sequence,
                'ccemail_sequence'   => $contact->ccemail_sequence,
                'bccemail_sequence'   => $contact->bccemail_sequence,
                'to_phone'   => $contact->to_phone,
                'user_type'   => $contact->type,
            ];
            if (in_array($module_type, ['Notes', 'Notes Created', 'Notes Update']) && isset($contact->note)) {
                $contactDetails->note = $contact->note->note ?? '';
            }
            if (in_array($module_type, ['Task', 'Task Created']) && isset($contact->task)) {
                $contactDetails->Task_Assigned_to = trim(($contact->task->assignedTo?->first_name ?? '') . ' ' . ($contact->task->assignedTo?->last_name ?? ''));
                $contactDetails->Task_due_date = $contact->task->due_date
                    ? Carbon::parse($contact->task->due_date)->format('Y-m-d')
                    : '';

                $contactDetails->Task_start_time   = $contact->task->appointment_start_time
                    ? Carbon::parse($contact->task->appointment_start_time)->format('Y-m-d H:i:s')
                    : '';
                $contactDetails->Task_description = $contact->task->description ?? '';
                $contactDetails->task_email = $contact->task->assignedTo?->work_email ?? '';
                $contactDetails->Task_status = $contact->task->status ?? '';
                $contactDetails->Task_priority = $contact->task->priority ?? '';
            }
            if (in_array($module_type, ['Appointment', 'Appointment Created', 'Appointment Update']) && isset($contact->appointment)) {
                $contactDetails->Appointment_meeting_link = $contact->appointment->meeting_url ?? '';
                $contactDetails->Appointment_title = $contact->appointment->appointment_title ?? '';
                $contactDetails->time = $contact->appointment->start_time ? date('H:i', strtotime($contact->appointment->start_time)) : '';
                $contactDetails->Appointment_date = $contact->appointment->start_time ? date('Y-m-d', strtotime($contact->appointment->start_time)) : '';
                $contactDetails->Appointment_description = $contact->appointment->additional_info ?? '';
                $contactDetails->Appointment_location = $contact->appointment->meeting_location ?? '';
            }

            if (in_array($module_type, ['Opportunity', 'Opportunity Created', 'Opportunity Updated', 'Opportunity Status Changed', 'Opportunity Stage Changed']) && isset($contact->opportunity)) {
                $contactDetails->Opportunity_name = $contact->opportunity->opportunity_name ?? '';
                $contactDetails->Opportunity_value = $contact->opportunity->opportunity_value ?? '';
                $contactDetails->Opportunity_stage = $contact->opportunity->opportunity_stage->name ?? '';
                $contactDetails->Opportunity_status = $contact->opportunity->selected_opportunityStatus->status ?? '';
                $contactDetails->Opportunity_source = $contact->opportunity->source_details->name ?? '';
                $contactDetails->Opportunity_pipleline = $contact->opportunity->pipline->name ?? '';
                $contactDetails->business_name = $contact->opportunity->business_name ?? '';
            }
            return $contactDetails;
        }
        return null;
    }

    public function formatSequenceSteps(EmailSequence $sequence)
    {

        $sequence->load(['sequencesstep.tags', 'sequencesstep.whatsappTemplate']);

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
                    'email_settings' => $step->email_settings,
                    'cc' => $step->cc,
                    'bcc' => $step->bcc,
                    'subject' => $step->subject,
                    'content_tags' => $step->content_tags,
                    'step_type' => $step->step_type,
                    'wait_for' => $step->wait_for,
                    'wait_for_duration' => $step->wait_for_duration,
                    'execution_time' => $step->execution_time,
                    'template' => $step->template,
                    'whatsapp_template_id' => $step->whatsapp_template_id,
                    'sent_limit' => $step->sent_limit,
                    'content' => $step->content,
                    'reply' => $step->reply,
                    'EmailSequencesStep_id' => $step->EmailSequencesStep_id,
                    'content_setting' => $step->content_setting,
                    'tags' => TagResource::collection($step->tags),
                ];
            })
            ->values();
        // dd($formattedSteps);
        $treeData = [
            'id' => $sequence->id,
            'name' => $sequence->name ?? 'Default Trigger',
            'title' => $sequence->trigger_event ?? 'Default Trigger',
            'trigger_model' => $sequence->trigger_model,
            'sequences' => $formattedSteps,
        ];
        return $treeData;
    }
    private function getEmployeeDatas($module_type, $module_id)
    {
        $resolveContact = function ($model) {
            if (!$model) return null;

            if ($model->contact_id) {
                return Contact::with(['tags', 'owner'])->find($model->contact_id);
            }

            if ($model->opportunity_id) {
                $opportunity = Opportunity::find($model->opportunity_id);
                if ($opportunity && $opportunity->contact_id) {
                    return Contact::with('tags')->find($opportunity->contact_id);
                }
            }
            return null;
        };
        switch ($module_type) {
            case 'Contact':
            case 'Contact Created':
            case 'Contact Updated':
            case 'Add Contact Tag':
            case 'Birthday Reminder':
            case 'Contact DND Mail':
            case 'Email Campaign':
                $contact = Contact::with(['tags', 'owner'])->find($module_id);
                if ($contact) {
                    if ($module_type == 'Contact Updated' || $module_type == 'Add Contact Tag') {
                        $contact->toemail_sequence = $contact->owner->work_email ?? $contact->email;
                        $contact->to_phone = $contact->owner->mobile_no ?? null;
                        $contact->type = 'owner';
                    } else {
                        $contact->toemail_sequence = $contact->email;
                        $contact->to_phone = $contact->phone_no ?? null;
                        $contact->type = 'contact';
                    }
                    $contact->ccemail_sequence = '';
                    $contact->bccemail_sequence = '';
                }
                break;

            case 'Notes':
            case 'Notes Created':
            case 'Notes Update':
                $note = Note::find($module_id);
                $contact = $resolveContact($note);
                if ($contact) {
                    $contact->toemail_sequence = $contact->owner->work_email ?? $contact->email;
                    $contact->ccemail_sequence = '';
                    $contact->bccemail_sequence = '';
                    $contact->to_phone = $contact->owner->mobile_no ?? null;
                    $contact->note = $note;
                    $contact->type = 'owner';
                }
                break;

            case 'Task':
            case 'Task Created':
            case 'Task Reminder':
                $task = Task::with('assignedTo')->find($module_id);
                $contact = $resolveContact($task);
                if ($contact) {
                    $contact->task = $task;
                    $contact->toemail_sequence = $task->assignedTo->work_email ?? $contact->email;
                    $contact->to_phone = $contact->owner->mobile_no ?? null;
                    $contact->ccemail_sequence = '';
                    $contact->bccemail_sequence = '';
                    $contact->type = 'owner';
                }

                break;

            case 'Appointment':
            case 'Appointment Created':
            case 'Appointment Update':
                $appointment = CalendarAppointment::with(['calendar.teamMember'])->find($module_id);
                $contact = $resolveContact($appointment);
                if ($contact) {
                    $contact->appointment = $appointment;
                    $contact->toemail_sequence = $contact->email;
                    $contact->ccemail_sequence = $appointment->calendar->teamMember->work_email ?? '';
                    $contact->to_phone = $contact->phone_no ?? null;
                    $contact->bccemail_sequence = '';
                    $contact->type = 'contact';
                }

                break;

            case 'Opportunity':
            case 'Opportunity Created':
            case 'Opportunity Updated':
            case 'Opportunity Status Changed':
            case 'Opportunity Stage Changed':
                $opportunity = Opportunity::with(['owner', 'source_details', 'pipline', 'opportunity_stage', 'selected_opportunityStatus'])->find($module_id);
                $contact = $resolveContact($opportunity);
                if ($contact) {
                    $contact->opportunity = $opportunity;
                    $contact->toemail_sequence = $opportunity->owner->work_email ?? $contact->email;
                    $contact->to_phone = $contact->owner->mobile_no ?? null;
                    $contact->ccemail_sequence = '';
                    $contact->bccemail_sequence = '';
                    $contact->type = 'owner';
                }
                break;

            default:
                $contact = null;
        }
        return $contact;
    }
    public function formatSequencetable($response)
    {
        $sequence = $response['data'];
        $flattened = [];
        $timezone = $response['data']['timezone']['name'] ?? 'Asia/Kolkata';
        foreach ($sequence['schedules'] as $schedule) {
            $contact = $this->getEmployeeDatas($schedule['trigger_for'], $schedule['module_id']);

            $contactName = $contact
                ? trim(($contact['first_name'] ?? '') . ' ' . ($contact['last_name'] ?? ''))
                : null;

            if (!$contact) {
                $note = $schedule['notes'] ?? null;
                if ($note && isset($note['contact'])) {
                    $contact = $note['contact'];
                    $contactName = trim(($contact['first_name'] ?? '') . ' ' . ($contact['last_name'] ?? ''));
                }
            }
            if (!$contact) {
                $tasks = $schedule['task'] ?? null;
                if ($tasks && count($tasks) > 0) {
                    $task = $tasks[0];
                    if (isset($task['contact'])) {
                        $contact = $task['contact'];
                        $contactName = trim(($contact['first_name'] ?? '') . ' ' . ($contact['last_name'] ?? ''));
                    }
                }
            }

            foreach ($schedule['steps'] as $step) {
                $sequenceStep = $step['sequenceStep'] ?? null;
                $template = $sequenceStep['template'] ?? null;
                $executionDatetime = null;
                if (!empty($step['execution_datetime'])) {
                    $executionDatetime = Carbon::parse($step['execution_datetime'], 'UTC')
                        ->setTimezone($timezone)
                        ->format('Y-m-d H:i:s');
                }
                $emailSentAt = null;
                if (!empty($step['updated_at'])) {
                    $emailSentAt = Carbon::parse($step['updated_at'], 'UTC')
                        ->setTimezone($timezone)
                        ->format('Y-m-d H:i:s');
                }
                $flattened[] = [
                    'sequence_name'            => $sequence['name'] ?? null,
                    'module_type'              => $schedule['module_type'] ?? null,
                    'trigger_for'              => $schedule['trigger_for'] ?? null,
                    'step_order'               => $step['step_order'] ?? null,
                    'email_sent'               => $step['email_sent'] ?? null,
                    'email_sent_at'            => ($step['email_sent'] == 1) ? $emailSentAt : null,
                    'email_sent_at_utc'            => ($step['email_sent'] == 1) ? $step['updated_at'] : null,
                    'email_schedule_datetime_utc'  => $step['execution_datetime'],
                    'email_schedule_datetime'  => $executionDatetime,
                    'action_name'              => $sequenceStep['action_name'] ?? null,
                    'template_name'            => $template['name'] ?? null,
                    'contact_name'             => $contactName,
                    'contact_email'            => $contact['email'] ?? null,
                ];
            }
        }
        return $flattened;
    }
    public function jsonResponse($data, string $successMessage, string $emptyMessage)
    {
        $records = $data['data'] ?? [];
        $meta = $data['pagination'] ?? null;
        $sort = $data['sorting'] ?? null;
        $links = $data['links'] ?? null;
        $hasData = false;
        if (is_array($records)) {
            $hasData = count($records) > 0;
        } elseif ($records instanceof \Illuminate\Support\Collection) {
            $hasData = $records->isNotEmpty();
        } elseif (!empty($records)) {
            $hasData = true;
        }

        if ($hasData) {
            $response = [
                'status'  => true,
                'message' => $successMessage,
                'data'    => $records,
            ];
            if ($meta !== null) {
                $response['pagination'] = $meta;
            }
            if ($sort !== null) {
                $response['sorting'] = $sort;
            }
            if ($links !== null) {
                $response['links'] = $links;
            }
            return response()->json($response, 200);
        }
        return response()->json([
            'status'  => false,
            'message' => $emptyMessage,
            'data'    => [],
        ], 200);
    }

    public function jsonError($errors = [], string $message = 'Validation failed.', int $statusCode = 422)
    {
        return response()->json([
            'status' => false,
            'message' => $message,
            'errors' => $errors,
        ], $statusCode);
    }
    public function recalculate(int $sequenceId): void
    {
        $sequence = EmailSequence::find($sequenceId)->where('record_status', 1)->where('publish_at', 1)->first();
        if (!$sequence) {
            return;
        }
        $sequenceSteps = EmailSequencesStep::where('sequences_id', $sequence->id)->where('record_status', 1)
            ->orderBy('step_order', 'asc')
            ->orderByRaw("FIELD(wait_for, 'Minutes', 'Hours', 'Days')")
            ->get();

        if ($sequenceSteps->isEmpty()) {
            return;
        }
        $scheduleIds = EmailSequencesScheduled::where('sequences_id', $sequence->id)
            ->pluck('id')
            ->toArray();

        if (!empty($scheduleIds)) {
            EmailSequencesScheduledStep::whereIn('scheduled_id', $scheduleIds)
                ->where('email_sent', false)
                ->update([
                    'record_status' => 0,
                    'updated_at'    => now('UTC'),
                ]);
        }

        // Fetch all schedules for this sequence
        $schedules = EmailSequencesScheduled::where('sequences_id', $sequence->id)->get();

        foreach ($schedules as $schedule) {
            $existingSteps = EmailSequencesScheduledStep::where('scheduled_id', $schedule->id)
                ->orderBy('execution_datetime', 'asc')
                ->get();

            $baseTime = $existingSteps->isNotEmpty()
                ? Carbon::parse($existingSteps->first()->execution_datetime, 'UTC')
                : Carbon::now('UTC');

            $send_at = $baseTime->copy();

            foreach ($sequenceSteps as $stp) {
                $existing = $existingSteps->firstWhere('sequences_steps_id', $stp->id);
                $duration = (float) $stp->wait_for_duration;

                // --- Calculate Send Time ---
                switch ($stp->wait_for) {
                    case 'Minutes':
                        $send_at->addMinutes($duration);
                        break;

                    case 'Hours':
                        $send_at->addMinutes($duration * 60);
                        break;

                    case 'Days':
                        $send_at->addDays($duration);
                        if (!empty($stp->execution_time)) {
                            [$hour, $minute] = explode(':', $stp->execution_time);
                            $send_at->setTime((int) $hour, (int) $minute);
                        }
                        break;
                }

                // --- Handle Allowed Days ---
                $daysOfWeek = [
                    0 => $sequence->include_sunday ?? false,
                    1 => $sequence->include_monday ?? false,
                    2 => $sequence->include_tuesday ?? false,
                    3 => $sequence->include_wednesday ?? false,
                    4 => $sequence->include_thursday ?? false,
                    5 => $sequence->include_friday ?? false,
                    6 => $sequence->include_saturday ?? false,
                ];

                if (in_array(true, $daysOfWeek, true) && $sequence->specific_time == 1) {
                    while (!$daysOfWeek[$send_at->dayOfWeek]) {
                        $send_at->addDay();
                    }
                }

                // --- Handle Time Window ---
                if (!empty($sequence->start_time) && !empty($sequence->end_time) && $sequence->specific_time == 1) {
                    $start = Carbon::parse($sequence->start_time, 'UTC');
                    $end = Carbon::parse($sequence->end_time, 'UTC');

                    if ($send_at->format('H:i') < $start->format('H:i')) {
                        $send_at->setTimeFrom($start);
                    } elseif ($send_at->format('H:i') > $end->format('H:i')) {
                        $send_at->addDay()->setTimeFrom($start);
                        if (in_array(true, $daysOfWeek, true)) {
                            while (!$daysOfWeek[$send_at->dayOfWeek]) {
                                $send_at->addDay();
                            }
                        }
                    }
                }

                // Skip if already sent
                if ($existing && $existing->email_sent) {
                    continue;
                }

                // Create new scheduled step
                EmailSequencesScheduledStep::create([
                    'scheduled_id'       => $schedule->id,
                    'sequences_steps_id' => $stp->id,
                    'step_order'         => $stp->step_order ?? 1,
                    'execution_datetime' => $send_at->toDateTimeString(),
                    'is_active'          => true,
                    'created_by'         => auth()->id() ?? null,
                    'created_ip'         => request()->ip(),
                ]);
            }
        }
    }

    public function SequenceModel(string $lang = null): array
    {
        return $this->translateTriggers(['Contacts', 'Opportunities', 'Appointments'], $lang);
    }

    public function SequenceModellist(string $model, ?string $lang = null): array
    {
        // If language not provided, get from authenticated user
        if (!$lang) {
            $user = auth()->user();
            $lang = $user ? $user->preferred_language : 'en';
        }

        $data = [
            'Contacts' => $this->translateTriggers([
                'Contact Created',
                'Contact Updated',
                'Add Contact Tag',
                'Notes Created',
                'Task Created',
                'Contact DND Mail',
                'Email Campaign'
            ], $lang),
            'Opportunities' => $this->translateTriggers([
                'Opportunity Created',
                'Opportunity Updated',
                'Opportunity Status Changed',
                'Opportunity Stage Changed'
            ], $lang),

            'Appointments' => $this->translateTriggers([
                'Appointment Created',
                'Appointment Update'
            ], $lang),
        ];

        return $data[$model] ?? [];
    }

    // Helper method for translation
    private function translateTriggers(array $triggers, string $lang): array
    {
        return array_map(function ($trigger) use ($lang) {
            return DynamicTranslator::auto_translate($trigger, $lang);
        }, $triggers);
    }
    public function BirthdayReminder()
    {
        $now = Carbon::now('UTC');
        $start = $now->format('m-d');
        $end = $now->copy()->addDays(30)->format('m-d');
        $model_type = 'Birthday Reminder';
        $model = 'Contacts';
        $contacts = Contact::where('record_status', 1)
            ->where('dnd_mail', 0)
            ->whereNotNull('dob')
            ->where('dob', '!=', '')   // <--- Required fix
            ->where(function ($q) use ($start, $end) {

                if ($start <= $end) {
                    $q->whereRaw("DATE_FORMAT(dob, '%m-%d') BETWEEN ? AND ?", [$start, $end]);
                } else {
                    $q->whereRaw("DATE_FORMAT(dob, '%m-%d') >= ?", [$start])
                        ->orWhereRaw("DATE_FORMAT(dob, '%m-%d') <= ?", [$end]);
                }
            })
            ->get();
        if ($contacts->isEmpty()) {
            return;
        }
        foreach ($contacts as $contact) {
            $exists = EmailSequencesScheduled::where('trigger_for', $model_type)
                ->where('module_type', $model)
                ->where('module_id', $contact->id)
                ->whereHas('steps', function ($q) {
                    $q->whereYear('execution_datetime', now()->year);
                })
                ->exists();

            if ($exists || !$contact->dob) {
                continue;
            }
            $this->emailsequencesscheduled($model_type, $model, $contact->id, $contact->dob);
        }
    }
    private function scheduleEmailStepReverse($seq_id, $schedule_id, $seq, $dob, $timezone = 'Asia/Kolkata')
    {
        $dobThisYear = Carbon::parse($dob)->setYear(now()->year)->format('Y-m-d');
        $baseDateLocal = Carbon::parse($dobThisYear, $timezone)->startOfDay();
        $baseDateUTC   = $baseDateLocal->copy()->setTimezone('UTC');
        $steps = EmailSequencesStep::where('record_status', 1)
            ->where('sequences_id', $seq_id)
            ->orderBy('step_order', 'ASC')
            ->get();
        $execUTC = $baseDateUTC->copy();
        foreach ($steps as $stp) {
            $duration = (float) $stp->wait_for_duration;
            switch ($stp->wait_for) {
                case 'Minutes':
                    $execUTC->subMinutes($duration);
                    break;
                case 'Hours':
                    $execUTC->subHours($duration);
                    break;
                case 'Days':
                    $execUTC->subDays($duration);
                    if (!empty($stp->execution_time)) {
                        [$h, $m] = explode(':', $stp->execution_time);
                        $execUTC = $execUTC
                            ->setTimezone($timezone)
                            ->setTime($h, $m, 0)
                            ->setTimezone('UTC');
                    }
                    break;
            }
            if ($execUTC->lt(now()->subDay())) {
                continue;
            }
            EmailSequencesScheduledStep::create([
                'scheduled_id'       => $schedule_id,
                'sequences_steps_id' => $stp->id,
                'step_order'         => $stp->step_order,
                'execution_datetime' => $execUTC->toDateTimeString(),
                'created_by'         => auth()->id() ?? null,
                'created_ip'         => request()->ip(),
            ]);
        }
    }
    private function taskReminderEmailSequnce($model, $model_type, $model_id)
    {
        $sequence = EmailSequence::select('id')
            ->active()->where('publish_at', 1)
            ->where('trigger_event', $model)
            ->get();
        if ($sequence->isEmpty()) {
            return;
        }
        $get_data = $this->getEmployeeDatas($model, $model_id);
        if (!$get_data) {
            return;
        }
        $baseDate = $get_data->task->start_date ?? null;
        // dd($get_data->task->start_date);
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
            $this->scheduleEmailStepTaskReverse($seq->id, $schedule->id, $seq, $baseDate);
        }
    }
    private function scheduleEmailStepTaskReverse($seq_id, $schedule_id, $seq, $date, $timezone = 'Asia/Kolkata')
    {
        $execLocal = Carbon::parse($date, $timezone);
        $steps = EmailSequencesStep::where('record_status', 1)
            ->where('sequences_id', $seq_id)
            ->orderBy('step_order', 'ASC')
            ->get();

        foreach ($steps as $stp) {
            $duration = (float) $stp->wait_for_duration;
            switch ($stp->wait_for) {
                case 'Minutes':
                    $execLocal = $execLocal->copy()->subMinutes($duration);
                    break;
                case 'Hours':
                    $execLocal = $execLocal->copy()->subHours($duration);
                    break;
                case 'Days':
                    $execLocal = $execLocal->copy()->subDays($duration);
                    if (!empty($stp->execution_time)) {
                        [$h, $m] = explode(':', $stp->execution_time);
                        $execLocal = $execLocal->copy()->setTime($h, $m, 0);
                    }
                    break;
            }
            $send_at = $execLocal->copy();
            $daysOfWeek = [
                0 => (bool) ($seq->include_sunday ?? false),
                1 => (bool) ($seq->include_monday ?? false),
                2 => (bool) ($seq->include_tuesday ?? false),
                3 => (bool) ($seq->include_wednesday ?? false),
                4 => (bool) ($seq->include_thursday ?? false),
                5 => (bool) ($seq->include_friday ?? false),
                6 => (bool) ($seq->include_saturday ?? false),
            ];

            if ($seq->specific_time == 1 && in_array(true, $daysOfWeek, true)) {
                while (!$daysOfWeek[$send_at->dayOfWeek]) {
                    $send_at = $send_at->copy()->addDay();
                }
            }
            if (
                $seq->specific_time == 1 &&
                !empty($seq->start_time) &&
                !empty($seq->end_time)
            ) {
                $start = Carbon::parse($seq->start_time, $timezone)
                    ->setDate($send_at->year, $send_at->month, $send_at->day);
                $end = Carbon::parse($seq->end_time, $timezone)
                    ->setDate($send_at->year, $send_at->month, $send_at->day);
                if ($send_at->lt($start)) {
                    $send_at = $start->copy();
                } elseif ($send_at->gt($end)) {
                    $send_at = $start->copy()->addDay();
                    if (in_array(true, $daysOfWeek, true)) {
                        while (!$daysOfWeek[$send_at->dayOfWeek]) {
                            $send_at = $send_at->copy()->addDay();
                        }
                    }
                }
            }
            $execUTCFinal = $send_at->copy()->setTimezone('UTC');
            EmailSequencesScheduledStep::create([
                'scheduled_id'       => $schedule_id,
                'sequences_steps_id' => $stp->id,
                'step_order'         => $stp->step_order,
                'execution_datetime' => $execUTCFinal->toDateTimeString(),
                'created_by'         => auth()->id() ?? null,
                'created_ip'         => request()->ip(),
            ]);
        }
    }
    public function whatappmessagesent($contactId, $templateId, $contactno, $userType)
    {
        $contact = Contact::findOrFail($contactId);

        if (!$contactno) {
            return;
        }
        return app(\App\Services\MessageService::class)->sendWhatsAppTemplate(
            $contact,
            $contactno,
            $templateId,
            ['language_code' => 'en_US']
        );
    }
    public function sentsms($contactId, $message, $contactno, $userType, $employee = null, $companydata = null)
    {
        $contact = Contact::findOrFail($contactId);

        if (!$contactno) {
            return;
        }
        if ($employee) {
            $companyData = $companydata ?? (object)[];
            $replacements = $this->getTemplateReplacements($employee, $companyData);
            $message = str_replace(array_keys($replacements), array_values($replacements), $message);
        }

        return app(\App\Services\MessageService::class)->send(
            $contact,
            \App\Models\Tenant\MessageLog::TYPE_SMS,
            $contactno,
            $message
        );
    }
    private function createAuditLog($auditable, $event, $oldValues = [], $newValues = [], $userId = null)
    {
        try {
            $auditData = [
                'auditable_type' => 'App\Models\Tenant\Contact',
                'auditable_id'   => $auditable->contact_id,
                'event'          => $event,

                'user_type'      => 'App\Models\Tenant\Employee',
                'user_id'        => $userId,
                'contact_id'     => $auditable->contact_id,

                'old_values'     => $oldValues,
                'new_values'     => $newValues,

                'url'            => app()->runningInConsole()
                    ? 'email-sequence-service'
                    : request()->fullUrl(),

                'ip_address'     => app()->runningInConsole()
                    ? '127.0.0.1'
                    : request()->ip(),

                'user_agent'     => app()->runningInConsole()
                    ? 'Email Sequence Service'
                    : request()->userAgent(),

                'tags'           => 'email-sequence',
            ];

            Log::info('Creating audit log', $auditData);

            Audit::create($auditData);
        } catch (\Exception $e) {
            Log::error('Failed to create audit log', [
                'error' => $e->getMessage(),
                'auditable_id' => $auditable->id ?? null
            ]);
        }
    }
    private function getTemplateReplacements($employee, $companyData)
    {
        return [
            Tags::CONTACT_NAME->value       => $employee->employee_name ?? '',
            Tags::CONTACT_NAME_ALT->value   => $employee->employee_name ?? '',
            Tags::EMAIL->value              => $employee->email ?? '',
            Tags::SOURCE->value             => $employee->source ?? '',
            Tags::TAG->value                => $employee->tag ?? '',
            Tags::PROJECT_BUDGET->value     => $employee->project_budget ?? '',
            Tags::JOB_TITLE->value          => $employee->job_title ?? '',
            Tags::FACEBOOK_URL->value       => $employee->facebook_url ?? '',
            Tags::INSTAGRAM_URL->value      => $employee->instagram_url ?? '',
            Tags::LINKEDIN_URL->value       => $employee->linkedin_url ?? '',
            Tags::NOTES->value              => $employee->note ?? '',
            Tags::COMPANY_NAME->value       => $companyData->company_name ?? '',
            Tags::SUPPORT_EMAIL->value      => $companyData->email ?? '',
            Tags::YEAR->value               => $companyData->year ?? now()->year,
            Tags::TASK_ASSIGNED_TO->value   => $employee->Task_Assigned_to ?? '',
            Tags::TASK_DUE_DATE->value      => $employee->Task_due_date ?? '',
            Tags::TASK_START_TIME->value    => $employee->Task_start_time ?? '',
            Tags::TASK_DESCRIPTION->value   => $employee->Task_description ?? '',
            Tags::TASK_STATUS->value        => $employee->Task_status ?? '',
            Tags::TASK_PRIORITY->value      => $employee->Task_priority ?? '',
            Tags::APPOINTMENT_MEETING_LINK->value => $employee->Appointment_meeting_link ?? '',
            Tags::APPOINTMENT_TITLE->value        => $employee->Appointment_title ?? '',
            Tags::APPOINTMENT_TIME->value         => $employee->time ?? '',
            Tags::APPOINTMENT_DATE->value         => $employee->Appointment_date ?? '',
            Tags::APPOINTMENT_DESCRIPTION->value  => $employee->Appointment_description ?? '',
            Tags::APPOINTMENT_LOCATION->value     => $employee->Appointment_location ?? '',
            Tags::OPPORTUNITY_NAME->value          => $employee->Opportunity_name ?? '',
            Tags::OPPORTUNITY_VALUE->value         => $employee->Opportunity_value ?? '',
            Tags::OPPORTUNITY_STAGE->value         => $employee->Opportunity_stage ?? '',
            Tags::OPPORTUNITY_STATUS->value        => $employee->Opportunity_status ?? '',
            Tags::OPPORTUNITY_SOURCE->value        => $employee->Opportunity_source ?? '',
            Tags::OPPORTUNITY_BUSINESS_NAME->value => $employee->business_name ?? '',
            Tags::OPPORTUNITY_PIPELINE->value      => $employee->Opportunity_pipleline ?? '',
        ];
    }

    public function processAiReply($parentId, $incomingId = null)
    {
        try {
            Log::info("processAiReply: Starting. Parent (sent) ID: {$parentId}, Incoming (received) ID: {$incomingId}");

            // 1. Find the INCOMING reply email (for body/thread context)
            $incomingLog = $incomingId ? EmailLog::find($incomingId) : null;
            Log::info("processAiReply: Incoming email log ID: " . ($incomingLog?->id ?? 'none'));

            // 2. Find the scheduled step that sent the parent email
            //    email_log_id stores the ID of the SENT email (parent)
            $scheduledStep = EmailSequencesScheduledStep::where('email_log_id', $parentId)->first();
            if (!$scheduledStep) {
                Log::warning("processAiReply: No scheduled step found with email_log_id: {$parentId}");
                return null;
            }
            Log::info("processAiReply: Found scheduled step ID: {$scheduledStep->id}");

            // 3. Find the child branch steps of the last sent step
            $childSteps = EmailSequencesStep::where('EmailSequencesStep_id', $scheduledStep->sequences_steps_id)
                ->where('record_status', 1)
                ->whereNotNull('reply')
                ->get();

            if ($childSteps->isEmpty()) {
                Log::info("processAiReply: No child branch steps found for parent step ID: {$scheduledStep->sequences_steps_id}");
                return null;
            }

            // 4. Get the enrollment
            $enrollment = EmailSequencesScheduled::find($scheduledStep->scheduled_id);
            if (!$enrollment) {
                Log::warning("processAiReply: Enrollment not found for scheduled_id: {$scheduledStep->scheduled_id}");
                return null;
            }

            // ✅ ONE REPLY IN ONE SEQUENCE STEP: Prevent duplicate replies for the same contact in the same sequence
            // Check if a reply has already been sent for this enrollment (contact + sequence)
            $contactId = $incomingLog?->contact_id ?? $enrollment->module_id;
            $existingReply = EmailSequencesScheduledStep::where('scheduled_id', $enrollment->id)
                ->where('type', 'reply')
                ->where('email_sent', 1)
                ->whereHas('sequence', function ($q) use ($contactId) {
                    $q->where('module_id', $contactId);
                })
                ->exists();

            if ($existingReply) {
                Log::info("processAiReply: Reply already processed for this enrollment and contact. Skipping duplicate reply. Parent ID: {$parentId}, Incoming ID: {$incomingId}, Contact ID: {$contactId}");
                return null;
            }

            // 5. Prepare the body for matching (from the INCOMING/received reply email)
            $body      = $incomingLog?->body ?? '';
            $bodyLower = strtolower(strip_tags($body));
            $bodyExact    = trim($bodyLower);

            // 6. Loop through all branch steps and check for a match
            foreach ($childSteps as $childStep) {
                $reply   = is_array($childStep->reply) ? $childStep->reply : json_decode($childStep->reply, true);
                $type    = $reply['type']  ?? '';
                $values  = (array)($reply['value'] ?? []);
                $isMatch = false;

                Log::info("processAiReply: Checking branch step ID: {$childStep->id}, type: {$type}, values: " . json_encode($values));

                if ($type === 'Contains Keyword') {
                    // Match if keyword exists anywhere in the body
                    foreach ($values as $keyword) {
                        if (str_contains($bodyLower, strtolower(trim($keyword)))) {
                            Log::info("processAiReply: [Contains Keyword] Match found: '{$keyword}'");
                            $isMatch = true;
                            break;
                        }
                    }
                } elseif ($type === 'Exact Match') {
                    // Match if the entire body exactly equals the keyword
                    foreach ($values as $keyword) {
                        if ($bodyExact === strtolower(trim($keyword))) {
                            Log::info("processAiReply: [Exact Match] Match found: '{$keyword}'");
                            $isMatch = true;
                            break;
                        }
                    }
                } elseif ($type === 'Regex Pattern') {
                    // Match if the body matches a regular expression
                    foreach ($values as $pattern) {
                        if (@preg_match($pattern, $body)) {
                            Log::info("processAiReply: [Regex Pattern] Match found with pattern: '{$pattern}'");
                            $isMatch = true;
                            break;
                        }
                    }
                }

                // 7. If matched, send the auto-reply immediately in the SAME thread
                if ($isMatch) {
                    Log::info("processAiReply: Auto-reply triggered! Sending step ID: {$childStep->id} for enrollment: {$enrollment->id}");

                    // Thread context: use the INCOMING (received) email so our reply
                    // goes back to the contact in the same conversation thread
                    $threadContext = $incomingLog ?? EmailLog::find($parentId);

                    Log::info("processAiReply: Thread context", [
                        'thread_id'    => $threadContext?->thread_id,
                        'in_reply_to'  => $threadContext?->message_id,
                        'reply_to_email' => $threadContext?->from_email,
                    ]);

                    $this->scheduleSpecificStep($childStep, $enrollment, $type, $threadContext);
                    return "Auto-reply sent for step: {$childStep->id}";
                }
            }

            Log::info("processAiReply: No branch match found. Parent ID: {$parentId}, Incoming ID: {$incomingId}");
            return null;
        } catch (\Exception $e) {
            Log::error("processAiReply: Failed - " . $e->getMessage(), ['trace' => $e->getTraceAsString()]);
            return null;
        }
    }

    /**
     * Handles immediate "Stop on Response" logic when an email arrives.
     * This runs before AI sentiment analysis to ensure wait/followup steps don't fire.
     */
    public function processIncomingReply($messageLog)
    {
        try {
            Log::info("processIncomingReply: Handling incoming mail ID {$messageLog->id} for 'Stop on Response' check.");
            $result = $this->getEnrollmentFromReply($messageLog);
            if (!$result) {
                Log::info("processIncomingReply: No matching enrollment found for mail ID {$messageLog->id}");
                return;
            }

            $enrollment = $result['enrollment'];
            $sequence   = $enrollment->sequence;
            $parentStepRecord = $result['scheduled_step'];
            $parentStepId     = $parentStepRecord->sequences_steps_id;

            // ✅ ONE REPLY IN ONE SEQUENCE STEP: Prevent duplicate replies for the same contact in the same sequence
            // Check if a reply has already been sent for this enrollment (contact + sequence)
            $contactId = $messageLog->contact_id ?? $enrollment->module_id;
            $existingReply = EmailSequencesScheduledStep::where('scheduled_id', $enrollment->id)
                ->where('type', 'reply')
                ->where('email_sent', 1)
                ->whereHas('sequence', function ($q) use ($contactId) {
                    $q->where('module_id', $contactId);
                })
                ->exists();

            if ($existingReply) {
                Log::info("processIncomingReply: Reply already processed for this enrollment and contact. Skipping duplicate reply for Contact ID: {$contactId}, Mail ID: {$messageLog->id}");
                return;
            }

            // 1. Stop on Response Logic
            if ($sequence && $sequence->stop_on_response) {
                $enrollment->update(['status' => 'closed']);
                Log::info("Sequence '{$sequence->name}' STOPPED (closed) for Contact ID: {$messageLog->contact_id} due to reply.");
            } else {
                Log::info("Sequence '{$sequence->name}' remains active. 'Stop on Response' is NOT enabled.");
            }

            // 2. Manual Keyword-Based Branching (Instant Reply)
            $childSteps = EmailSequencesStep::where('EmailSequencesStep_id', $parentStepId)
                ->where('record_status', 1)
                ->whereNotNull('reply')
                ->get();

            if ($childSteps->isEmpty()) {
                Log::info("processIncomingReply: No branch child steps found for parent step ID: {$parentStepId}. Manual branching skipped.");
                return;
            }

            $incomingBody = strtolower(strip_tags($messageLog->body));

            foreach ($childSteps as $stepConfig) {
                // $replyFinder structure: {"type":"positive","value":["yes", "confirm"]}
                $replyFinder = $stepConfig->reply;
                if (!is_array($replyFinder)) continue;

                $keywords = $replyFinder['value'] ?? [];
                if (!is_array($keywords)) continue;

                foreach ((array)$keywords as $keyword) {
                    if (str_contains($incomingBody, strtolower(trim($keyword)))) {
                        Log::info("Manual keyword match! Found '{$keyword}' in body. Sending branch step ID: {$stepConfig->id} for enrollment: {$enrollment->id}");
                        // Send immediately as a reply in the same thread
                        $this->scheduleSpecificStep($stepConfig, $enrollment, "manual:{$keyword}", $messageLog);
                        return; // Stop after first match is triggered
                    }
                }
            }
        } catch (\Exception $e) {
            Log::error("Immediate sequence reply processing failed: " . $e->getMessage());
        }
    }

    /**
     * Helper to find active enrollment and the parent step record for a reply.
     */
    protected function getEnrollmentFromReply($messageLog)
    {
        // 1. Find the parent sent email to identify which step this is a reply to
        $parentEmail = null;

        if (!empty($messageLog->parent_id)) {
            $parentEmail = EmailLog::find($messageLog->parent_id);
        }

        if (!$parentEmail && !empty($messageLog->in_reply_to)) {
            $parentEmail = EmailLog::where('message_id', $messageLog->in_reply_to)->first();
        }

        if (!$parentEmail && !empty($messageLog->thread_id)) {
            Log::info("getEnrollmentFromReply: Searching by thread_id: " . $messageLog->thread_id);
            $parentEmail = EmailLog::where('thread_id', $messageLog->thread_id)
                ->where('id', '<', $messageLog->id)
                ->where(function ($q) {
                    $q->where('status', 'SENT')->orWhere('status', 'sent');
                })
                ->orderBy('id', 'desc')
                ->first();
        }

        if (!$parentEmail) {
            Log::warning("getEnrollmentFromReply: Could not find parent email for log ID: " . $messageLog->id);
            return null;
        }

        Log::info("getEnrollmentFromReply: Found parent email ID: " . $parentEmail->id);

        // 2. Find the scheduled step record that sent this parent email
        $scheduledStepRecord = EmailSequencesScheduledStep::where('email_log_id', $parentEmail->id)->first();
        if (!$scheduledStepRecord) {
            // Fallback: search by message_id
            $scheduledStepRecord = EmailSequencesScheduledStep::where('message_id', $parentEmail->message_id)->first();
        }

        if (!$scheduledStepRecord) {
            Log::warning("getEnrollmentFromReply: Could not find scheduled step record for parent email ID: " . $parentEmail->id);
            return null;
        }

        Log::info("getEnrollmentFromReply: Found scheduled step ID: " . $scheduledStepRecord->id . ", Enrollment ID: " . $scheduledStepRecord->scheduled_id);

        $enrollment = EmailSequencesScheduled::where('id', $scheduledStepRecord->scheduled_id)
            ->get();
        foreach ($enrollment as $key => $value) {
        }

        if (!$enrollment) {
            return null;
        }

        return [
            'enrollment' => $enrollment,
            'scheduled_step' => $scheduledStepRecord,
            'parent_log' => $parentEmail
        ];
    }

    /**
     * Immediately sends a branch email as a reply to the contact's original message thread.
     * Stores two logs: EmailSequencesScheduledStep (audit) + EmailLog (the actual email sent).
     */
    protected function scheduleSpecificStep($stepConfig, $enrollment, $sentiment, $incomingReply = null)
    {
        try {
            Log::info("scheduleSpecificStep: Starting immediate dispatch for branch step {$stepConfig->id} (Sentiment: {$sentiment})", ['enrollment_id' => $enrollment->id]);
            $now = Carbon::now('UTC');

            // --- 1. Template content ---
            $template = $stepConfig->template;
            $subject  = $template?->subject ?? $stepConfig->subject ?? 'Follow-up';
            $content  = $template?->html_content ?? $stepConfig->content ?? '';

            // --- 2. Contact & sender ---
            $contact = Contact::find($enrollment->module_id ?? $enrollment->contact_id ?? null);
            if (!$contact) {
                Log::warning("scheduleSpecificStep: Cannot find contact for enrollment ID: " . $enrollment->id);
                return;
            }

            Log::info("scheduleSpecificStep: Preparing reply for " . $contact->email);

            $fromEmail = $stepConfig->from_email ?? $enrollment->sequence?->from_email ?? null;

            // --- 2.5. FORCE use of parent's email for replies ---
            // When replying to an incoming email, use the SAME email address that received the message.
            // This ensures replies come from the correct inbox (Gmail/Outlook/custom SMTP).
            if ($incomingReply) {
                $parentEmail = EmailLog::find($incomingReply->parent_id);
                if (!$parentEmail && !empty($incomingReply->in_reply_to)) {
                    // Try to find parent by in_reply_to message_id
                    $parentEmail = EmailLog::where('message_id', $incomingReply->in_reply_to)->first();
                }
                if (!$parentEmail && !empty($incomingReply->thread_id)) {
                    // Fallback: find the sent email in the same thread
                    $parentEmail = EmailLog::where('thread_id', $incomingReply->thread_id)
                        ->where('id', '<', $incomingReply->id)
                        ->where(function ($q) {
                            $q->where('status', 'SENT')->orWhere('status', 'sent');
                        })
                        ->orderBy('id', 'desc')
                        ->first();
                }

                if ($parentEmail && !empty($parentEmail->connected_email)) {
                    Log::info("scheduleSpecificStep: Forcing from_email to parent's connected_email: {$parentEmail->connected_email}");
                    $fromEmail = $parentEmail->connected_email;
                } elseif ($parentEmail && !empty($parentEmail->from_email)) {
                    Log::info("scheduleSpecificStep: Forcing from_email to parent's from_email: {$parentEmail->from_email}");
                    $fromEmail = $parentEmail->from_email;
                }
            }

            // --- 3. Placeholder replacements ---
            $tenantDb      = \Illuminate\Support\Facades\DB::connection('tenant')->getDatabaseName();
            $companyRecord = \App\Models\Company::where('database_name', $tenantDb)->first();
            $companyData   = (object)[
                'company_name' => $companyRecord?->name ?? 'CRM',
                'email'        => $companyRecord?->email ?? 'noreply@crm.com',
                'year'         => date('Y'),
            ];
            $employee = (object)[
                'contact_id'       => $contact->id,
                'toemail_sequence' => $contact->email,
                'first_name'       => $contact->first_name,
                'last_name'        => $contact->last_name,
                'phone_no'         => $contact->phone_no,
            ];
            $replacements = $this->getTemplateReplacements($employee, $companyData);
            $subject = str_replace(array_keys($replacements), array_values($replacements), $subject);
            $content = str_replace(array_keys($replacements), array_values($replacements), $content);

            // --- 4. Thread context from the incoming reply ---
            $replyToMessageId = null;
            $threadId         = null;
            $parentLogId      = null;

            if ($incomingReply) {
                $replyToMessageId = $incomingReply->message_id;
                $threadId         = $incomingReply->thread_id;
                $parentLogId      = $incomingReply->id;
                Log::info("scheduleSpecificStep: Thread context found from incomingReply ID: {$incomingReply->id}");
            } else {
                // Fallback: find the latest sent email for this enrollment
                $latestStep = EmailSequencesScheduledStep::where('scheduled_id', $enrollment->id)
                    ->where('email_sent', 1)
                    ->whereNotNull('email_log_id')
                    ->latest('id')
                    ->first();
                if ($latestStep) {
                    $sentLog          = EmailLog::find($latestStep->email_log_id);
                    $replyToMessageId = $sentLog?->message_id;
                    $threadId         = $sentLog?->thread_id;
                    $parentLogId      = $sentLog?->id;
                    Log::info("scheduleSpecificStep: Thread context fallback found from parent log ID: {$parentLogId}");
                }
            }

            // --- 5. Build subject as a reply ---
            $replySubject = 'Re: ' . ltrim(preg_replace('/^Re:\s*/i', '', $subject));

            // --- 6. Create the EmailLog record (with reply headers) ---
            $emailLog = EmailLog::create([
                'contact_id'  => $contact->id,
                'agent_id'    => $enrollment->agent_id ?? null,
                'parent_id'   => $parentLogId,
                'in_reply_to' => $replyToMessageId,
                'thread_id'   => $threadId,
                'subject'     => $replySubject,
                'body'        => $content,
                'from_email'  => $fromEmail,
                'from_name'   => $stepConfig->from_name ?? null,
                'to_email'    => $contact->email,
                'status'      => 'PENDING',
                'email_type'  => 'sent',
                'created_by'  => $enrollment->agent_id ?? null,
            ]);

            // --- 7. Send immediately via Gmail / Outlook / SMTP ---
            $sentEmailLog = $this->sendReplyViaIntegration($emailLog, $fromEmail, $threadId, $replyToMessageId);
            $sentOk = $sentEmailLog && $sentEmailLog->status === EmailLog::STATUS_SENT;

            if ($sentOk) {
                Log::info("scheduleSpecificStep: SUCCESS - Email sent for step {$stepConfig->id}");
            } else {
                Log::error("scheduleSpecificStep: FAILED - Email send failed for step {$stepConfig->id}");
            }

            // --- 8. Create the ScheduledStep audit log ---
            EmailSequencesScheduledStep::create([
                'scheduled_id'       => $enrollment->id,
                'sequences_steps_id' => $stepConfig->id,
                'step_order'         => $stepConfig->step_order,
                'execution_datetime' => $now->toDateTimeString(),
                'email_sent'         => $sentOk ? 1 : 2,
                'email_log_id'       => $emailLog->id,
                'message_id'         => $sentEmailLog?->message_id ?? null,
                'record_status'      => 1,
                'type'               => 'reply',
                'created_by'         => null,
                'created_ip'         => '127.0.0.1',
            ]);

            // --- 9. Re-open enrollment if branch is continuing ---
            if ($enrollment->status === 'closed') {
                $enrollment->update(['status' => 'opened']);
            }

            Log::info("Branch step ID {$stepConfig->id} sent immediately (sentiment: {$sentiment}). EmailLog: {$emailLog->id}, Sent: " . ($sentOk ? 'YES' : 'NO'));
        } catch (\Exception $e) {
            Log::error("scheduleSpecificStep failed: " . $e->getMessage(), ['trace' => $e->getTraceAsString()]);
        }
    }

    /**
     * Sends an EmailLog as a threaded reply via whatever integration is configured.
     */
    protected function sendReplyViaIntegration(EmailLog $emailLog, $fromEmail, $threadId = null, $inReplyToMessageId = null)
    {
        $providerUsed = 'system';
        $mailSent     = false;

        if (!empty($fromEmail)) {
            $integration = Integration::whereIn('account_identifier', ['email', 'imap_smtp'])
                ->where('connected_account', $fromEmail)
                ->first();

            if ($integration) {
                if (preg_match('/^outlook(?:-\d+)?$/', $integration->provider)) {
                    $result = $this->sendOutlookReply($emailLog, $fromEmail, $integration, $threadId, $inReplyToMessageId);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $integration->provider;
                        EmailLog::disableAuditing();
                        $emailLog->update([
                            'message_id'      => $result['message_id'] ?? null,
                            'thread_id'       => $result['thread_id'] ?? $threadId,
                            'references'      => $result['references'] ?? null,
                            'mail_user_id'    => $result['mail_user_id'] ?? null,
                            'connected_email' => $fromEmail,
                        ]);
                        EmailLog::enableAuditing();
                    }
                } elseif (preg_match('/^gmail(?:-\d+)?$/', $integration->provider)) {
                    $result = $this->sendGmailReply($emailLog, $fromEmail, $integration, $threadId, $inReplyToMessageId);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = $integration->provider;
                        EmailLog::disableAuditing();
                        $emailLog->update([
                            'message_id'      => $result['message_id'] ?? null,
                            'thread_id'       => $result['thread_id'] ?? $threadId,
                            'connected_email' => $fromEmail,
                        ]);
                        EmailLog::enableAuditing();
                    }
                } elseif ($integration->provider === 'imap_smtp') {
                    $result = $this->sendViaCustomSmtpIntegration($emailLog, $fromEmail, $integration);
                    if ($result['success']) {
                        $mailSent     = true;
                        $providerUsed = 'imap_smtp';
                    }
                }
            }
        }

        // Fallback: system SMTP
        if (!$mailSent) {
            Mail::to($emailLog->to_email)->send(new \App\Mail\EmailMailable($emailLog, $fromEmail ?? config('mail.from.address')));
            $providerUsed = 'system';
        }

        $emailLog->update([
            'sent_at'  => now(),
            'status'   => 'SENT',
            'provider' => $providerUsed,
        ]);

        return $emailLog;
    }

    /**
     * Send an Outlook reply in the same conversation thread.
     */
    protected function sendOutlookReply(EmailLog $emailLog, $fromEmail, $integration, $threadId = null, $inReplyToMessageId = null)
    {
        try {
            $config      = json_decode($integration->value, true);
            $accessToken = $config['access_token'];

            // Try Graph /reply if we have a Graph message ID (no @ sign means it's a Graph ID, not Internet Message ID)
            if ($inReplyToMessageId && !str_contains($inReplyToMessageId, '@')) {
                $response = Http::withToken($accessToken)
                    ->post("https://graph.microsoft.com/v1.0/me/messages/{$inReplyToMessageId}/reply", [
                        'comment' => $emailLog->body,
                    ]);

                if ($response->status() === 401) {
                    $accessToken = $this->refreshOutlookToken($integration);
                    $response    = Http::withToken($accessToken)
                        ->post("https://graph.microsoft.com/v1.0/me/messages/{$inReplyToMessageId}/reply", [
                            'comment' => $emailLog->body,
                        ]);
                }

                if ($response->successful()) {
                    usleep(500000);
                    $sentMsg = Http::withToken($accessToken)
                        ->get("https://graph.microsoft.com/v1.0/me/messages?\$top=1&\$orderby=sentDateTime desc")
                        ->json();
                    $msg = $sentMsg['value'][0] ?? null;
                    return [
                        'success'     => true,
                        'message_id'  => $msg['internetMessageId'] ?? null,
                        'references'  => $msg['id'] ?? null,
                        'thread_id'   => $msg['conversationId'] ?? $threadId,
                        'mail_user_id' => $msg['id'] ?? null,
                    ];
                }
            }

            // Fallback: regular sendMail via Outlook (still in same conversation if subject matches)
            return $this->sendViaOutlookIntegration($emailLog, $fromEmail, $integration);
        } catch (\Exception $e) {
            Log::error("Outlook Reply Send Error: " . $e->getMessage());
            return ['success' => false];
        }
    }

    /**
     * Send a Gmail reply in the same thread using In-Reply-To + threadId.
     */
    protected function sendGmailReply(EmailLog $emailLog, $fromEmail, $integration, $threadId = null, $inReplyToMessageId = null)
    {
        try {
            $accessToken = $this->refreshGmailToken($integration);
            $subject     = $this->encodeSubject($emailLog->subject);

            // Build RFC-2822 message with threading headers
            $rawMessage  = "From: {$fromEmail}\r\n";
            $rawMessage .= "To: {$emailLog->to_email}\r\n";
            $rawMessage .= "Subject: {$subject}\r\n";
            if ($inReplyToMessageId) {
                $rawMessage .= "In-Reply-To: {$inReplyToMessageId}\r\n";
                $rawMessage .= "References: {$inReplyToMessageId}\r\n";
            }
            $rawMessage .= "MIME-Version: 1.0\r\n";
            $rawMessage .= "Content-Type: text/html; charset=utf-8\r\n\r\n";
            $rawMessage .= $emailLog->body;

            $raw = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($rawMessage));

            $payload = ['raw' => $raw];
            if ($threadId) {
                $payload['threadId'] = $threadId; // Gmail threads replies by threadId
            }

            $response = Http::withToken($accessToken)
                ->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", $payload);

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'success'    => true,
                    'message_id' => $data['id'],
                    'thread_id'  => $data['threadId'],
                ];
            }

            Log::error("Gmail reply failed: " . json_encode($response->json()));
            return ['success' => false];
        } catch (\Exception $e) {
            Log::error("Gmail Reply Send Error: " . $e->getMessage());
            return ['success' => false];
        }
    }
}
