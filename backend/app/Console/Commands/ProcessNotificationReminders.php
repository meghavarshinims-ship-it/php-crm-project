<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant\NotificationTrigger;
use App\Models\Tenant\NotificationTriggerLog;
use App\Models\Tenant\Contact;
use App\Services\Tenant\ContactNotificationService;
use App\Services\TenantService;
use App\Models\Company;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class ProcessNotificationReminders extends Command
{
    protected $signature = 'notifications:process-reminders';

    protected $description = 'Process dynamic contact notifications and emails based on DB rules across all tenants';

    public function handle(ContactNotificationService $notificationService, TenantService $tenantService)
    {
        $this->info("Starting dynamic notification execution across all tenants...");
        $now = now();

        $tenants = Company::all();

        foreach ($tenants as $company) {
            try {
                // Multi-Tenant Context Switch
                DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                DB::reconnect('tenant');

                $this->info("Processing Tenant: {$company->name} ({$company->identifier})");

                // 1. Fetch active triggers
                $triggers = NotificationTrigger::where('record_status', 1)->get();
                if ($triggers->isEmpty()) {
                    continue; // No rules configured for this specific tenant
                }

                foreach ($triggers as $trigger) {
                    $columnName = $trigger->column_name;
                    $daysThreshold = (int) $trigger->days;
                    $isRecursive = (bool) $trigger->recursive;

                    if (empty($columnName)) {
                        continue; // Skip invalid configs
                    }

                    // 2. Fetch contacts dynamically across huge chunks for performance
                    $query = Contact::query()
                        ->where(function ($q) use ($columnName) {
                            if (\Illuminate\Support\Facades\Schema::hasColumn('contacts', $columnName)) {
                                $q->whereNotNull($columnName);
                            }
                            $q->orWhereNotNull('custom_fields->' . $columnName);
                        });

                    $query->orderBy('id')->chunk(500, function ($contacts) use ($trigger, $columnName, $daysThreshold, $isRecursive, $now, $notificationService, $company) {
                        foreach ($contacts as $contact) {
                            
                            // 3. Resolve Field
                            $fieldDate = $notificationService->resolveDynamicFieldDate($contact, $columnName);
                            if (!$fieldDate) {
                                continue; 
                            }

                            // 4. Calculate Difference
                            $diffDays = $fieldDate->diffInDays($now, false);

                            // 5. Check Threshold condition
                            if ($diffDays < $daysThreshold) {
                                continue; 
                            }

                            // 6. Check Execution Logs specifically for THIS contact and trigger
                            $lastLog = NotificationTriggerLog::where('trigger_id', $trigger->id)
                                ->where('contact_id', $contact->id)
                                ->where('status', 'success')
                                ->orderByDesc('sent_at')
                                ->first();

                            // 7. Apply recursive or one-time safety rules
                            if ($isRecursive) {
                                if ($lastLog) {
                                    $daysSinceLastLog = $lastLog->sent_at->diffInDays($now);
                                    if ($daysSinceLastLog < $daysThreshold) {
                                        continue;
                                    }
                                }
                            } else {
                                if ($lastLog) {
                                    continue;
                                }
                            }

                            // 8. Execute sending...
                            $status = 'success';
                            $responseMsg = null;

                            try {
                                if (strtolower($trigger->sent_type) === 'notification') {
                                    $this->sendInAppNotification($contact, $trigger);
                                    $responseMsg = 'In-App Notification dispatched';
                                } elseif (strtolower($trigger->sent_type) === 'email') {
                                    $this->sendEmail($contact, $trigger);
                                    $responseMsg = 'Email successfully sent via mailer';
                                } else {
                                    $status = 'failed';
                                    $responseMsg = "Unknown sent_type: {$trigger->sent_type}";
                                }
                            } catch (\Exception $e) {
                                $status = 'failed';
                                $responseMsg = substr($e->getMessage(), 0, 500); 
                            }

                            // 9. Store Immutable Log
                            NotificationTriggerLog::create([
                                'trigger_id' => $trigger->id,
                                'contact_id' => $contact->id,
                                'sent_type' => $trigger->sent_type ?? 'Unknown',
                                'sent_at' => $now,
                                'status' => $status,
                                'response' => $responseMsg
                            ]);

                            if ($status === 'success') {
                                $trigger->update(['last_sent_at' => $now]);
                            }

                            Log::info("Trigger #{$trigger->id} executed for Contact #{$contact->id} - Status: {$status} (Tenant: {$company->identifier})");
                        }
                    });
                }
            } catch (\Exception $e) {
                $this->error("Error processing Tenant {$company->name}: " . $e->getMessage());
                Log::error("Notification Reminders Failed for Tenant", [
                    'tenant' => $company->identifier,
                    'error' => $e->getMessage()
                ]);
            }
        }

        $this->info("Completed scheduled notification execution across all tenants!");
    }

    private function sendInAppNotification(Contact $contact, NotificationTrigger $trigger)
    {
        if (!$trigger->employee_id) {
            throw new \Exception("No employee_id attached to this notification trigger.");
        }

        // Send an In-App Notification directly to the employee assigned to this trigger
        \App\Models\Tenant\Notification::create([
            'related_model' => 'Contact',
            'related_model_id' => $contact->id,
            'title' => $trigger->notification_title ?? ('Automated Reminder: ' . ucfirst($trigger->column_name)),
            'description' => $trigger->notification_description ?? ('A reminder rule was met for Contact: ' . trim($contact->first_name . ' ' . $contact->last_name)),
            'type' => 'in_app', // Allowed ENUM: 'email', 'in_app', 'sms', 'system'
            // Authored by the user who created the DB trigger
            'created_by_user_id' => $trigger->created_by,
            // Sent explicitly to the target employee
            'assigned_to_user_id' => $trigger->employee_id,
            'is_read' => 0,
            'is_active' => 1,
        ]);
    }

    private function sendEmail(Contact $contact, NotificationTrigger $trigger)
    {
        if (!$trigger->employee_id) {
            throw new \Exception("No employee_id attached to this notification trigger.");
        }

        $employee = \App\Models\Tenant\Employee::find($trigger->employee_id);

        if (!$employee || empty($employee->work_email)) {
            // Alternatively fallback to ->email if work_email isn't robust
            $email = $employee->email ?? null;
            if (!$email) {
                throw new \Exception("Target Employee #{$trigger->employee_id} has no valid work_email.");
            }
        } else {
            $email = $employee->work_email;
        }

        $title = $trigger->title ?? ('CRM Reminder: ' . ucfirst($trigger->column_name));
        $desc = $trigger->description ?? "An automated reminder has been triggered for your contact: {$contact->first_name} {$contact->last_name}.\nThis was triggered by the rule monitoring: {$trigger->column_name}.";

        $msg = "Hello {$employee->first_name},\n\n{$desc}\n\nPlease review this contact in your CRM dashboard.";

        \Illuminate\Support\Facades\Mail::raw($msg, function ($mail) use ($email, $title) {
            $mail->to($email)
                 ->subject($title);
        });
    }   
}
