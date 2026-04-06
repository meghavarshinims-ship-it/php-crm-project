<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Company;
use App\Models\Tenant\ReportSchedule;
use App\Models\Tenant\Employee;
use App\Services\TenantService;
use App\Services\Tenant\ReportService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Mail\ReportMail;

class SendScheduledReports extends Command
{
    protected $signature = 'reports:send-scheduled';
    protected $description = 'Dispatch structured multi-tenant scheduled reports sequentially via CRON.';

    public function handle(TenantService $tenantService)
    {
        $this->info("Starting Scheduled Reporting CRON...");

        $tenants = Company::all();

        foreach ($tenants as $company) {
            try {
                DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                DB::reconnect('tenant');

                $tenantId = $company->id; // Safely reference

                // Chunk across huge report tables if scaling
                ReportSchedule::where('is_active', 1)
                    ->where('next_run_at', '<=', now())
                    ->chunk(100, function ($schedules) use ($tenantId) {

                        foreach ($schedules as $schedule) {
                            try {
                                $range = $this->getDateRange($schedule->duration_type);
                                
                                $data = ReportService::generate($schedule->report_type, $range, $tenantId);

                                $recipientIds = $schedule->recipients ?? [];

                                foreach ($recipientIds as $userId) {
                                    $employee = Employee::find($userId);

                                    if (!$employee) continue;

                                    if (in_array($schedule->send_via, ['email', 'both'])) {
                                        $emailAddr = $employee->work_email ?? $employee->email;
                                        if ($emailAddr) {
                                            $employeeName = trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''));
                                            $employeeName = $employeeName ?: 'User';
                                            Mail::to($emailAddr)->send(new ReportMail($data, $employeeName));
                                        }
                                    }

                                    if (in_array($schedule->send_via, ['notification', 'both'])) {
                                        // Trigger System Native Notification
                                        \App\Models\Tenant\Notification::create([
                                            'related_model' => 'ReportSchedule',
                                            'related_model_id' => $schedule->id,
                                            'title' => "Opportunity Report – {$range['label']} ({$range['start']->format('M d')} - {$range['end']->format('M d')})",
                                            'description' => "Your automated {$schedule->report_type} report has been successfully generated.",
                                            'type' => 'in_app',
                                            'created_by_user_id' => 1,
                                            'assigned_to_user_id' => $employee->id,
                                            'is_read' => 0,
                                            'is_active' => 1,
                                        ]);
                                    }
                                }

                                $schedule->update([
                                    'last_sent_at' => now(),
                                    'next_run_at'  => $this->getNextRun($schedule->duration_type)
                                ]);

                            } catch (\Exception $reqExc) {
                                Log::error("Failed to generate report schema #{$schedule->id}: " . $reqExc->getMessage());
                            }
                        }

                    });

            } catch (\Exception $e) {
                $this->error("CRON Reporting failed for Tenant ID {$company->id}: " . $e->getMessage());
            }
        }
        
        $this->info("Completed all report processing.");
    }

    private function getDateRange($duration)
    {
        $now = now();
        return match ($duration) {
            'daily' => ['start' => $now->copy()->subDay()->startOfDay(), 'end' => $now->copy()->subDay()->endOfDay(), 'label' => 'Daily'],
            'weekly' => ['start' => $now->copy()->subWeek()->startOfDay(), 'end' => $now->copy()->subWeek()->endOfDay(), 'label' => 'Weekly'],
            'monthly' => ['start' => $now->copy()->subMonth()->startOfMonth(), 'end' => $now->copy()->subMonth()->endOfMonth(), 'label' => 'Monthly'],
            'yearly' => ['start' => $now->copy()->subYear()->startOfYear(), 'end' => $now->copy()->subYear()->endOfYear(), 'label' => 'Yearly'],
            default => ['start' => $now->copy()->startOfDay(), 'end' => $now->copy()->endOfDay(), 'label' => 'Custom']
        };
    }

    private function getNextRun($duration)
    {
        return match ($duration) {
            'daily' => now()->addDay()->startOfDay(),
            'weekly' => now()->addWeek()->startOfDay(),
            'monthly' => now()->addMonth()->startOfDay(),
            'yearly' => now()->addYear()->startOfDay(),
            default => now()->addDay()->startOfDay(),
        };
    }
}
