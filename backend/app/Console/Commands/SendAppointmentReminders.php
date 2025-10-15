<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant\CalendarAppointment;
use App\Mail\AppointmentReminderMail;
use Illuminate\Support\Facades\Config;
use App\Models\Company;
use Illuminate\Support\Facades\Mail;
use Carbon\Carbon;

use Illuminate\Support\Facades\DB;

class SendAppointmentReminders extends Command
{
    protected $signature = 'appointments:send-reminders';
    protected $description = 'Send reminder emails before appointment start time';

    public function handle()
    {
        $tenants = Company::on('mysql')->get();

        foreach ($tenants as $company) {
            // if ($company->database_name !== 'archescrm_tenent_ramesh') {
            //     continue;
            // }
            // Switch tenant DB
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');
            $nowUtc = Carbon::now('UTC');

            $this->info("⏰ Running reminder job at {$nowUtc->toDateTimeString()} UTC");
            
            // Eager load calendar timezone to avoid N+1 problem
            CalendarAppointment::with('calendar')->where('reminder_enabled', true)
                ->where('reminder_sent', false)
                ->where('status', 'confirmed')
                ->whereNull('reminder_sent_at')
                ->with('calendar.timezone')
                ->chunk(100, function ($appointments) use ($nowUtc) {
                    // dd(now('UTC'));
                    // dd($appointments);
                    foreach ($appointments as $appointment) {
                        try {
                            if (empty($appointment->email) ) {
                                $this->info("Skipping appointment ID {$appointment->id} — no email address.");
                                continue;
                            }

                            $calendarTz = $appointment->calendar->timezone->name ?? 'UTC';

                            $startTimeUtc = Carbon::parse($appointment->start_time);
                            $startTimeCalendarTz = $startTimeUtc->copy()->setTimezone($calendarTz);

                            $reminderBefore = $appointment->reminder_before_minutes ?? 30;

                            $reminderTimeCalendarTz = $startTimeCalendarTz->copy()->subMinutes($reminderBefore);
                            $reminderTimeUtc = $reminderTimeCalendarTz->copy()->setTimezone('UTC');

                            // Check if it's time to send reminder
                            if ($nowUtc->greaterThanOrEqualTo($reminderTimeUtc) && $nowUtc->lessThan($startTimeUtc)) {

                                Mail::to($appointment->email)
                                    ->send(new AppointmentReminderMail($appointment));

                                
                                $appointment->update(['reminder_sent_at' => now('UTC')]);
                                $appointment->update(['reminder_sent' => true]);
                                

                                $this->info("✅ Reminder sent to {$appointment->email} (Appointment ID: {$appointment->id})");
                            }
                        } catch (\Exception $e) {
                            $this->error("❌ Failed to send reminder for appointment ID {$appointment->id}: {$e->getMessage()}");
                        }
                    }
                });

            $this->info('✅ Reminder job finished.');
         
            DB::disconnect('tenant');
            DB::purge('tenant');
        }
    }
}
