<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant\CalendarAppointment;
use App\Mail\AppointmentReminderMail;
use Carbon\Carbon;
use Illuminate\Support\Facades\Mail;

class SendAppointmentReminders extends Command
{
    protected $signature = 'appointments:send-reminders';
    protected $description = 'Send reminder emails before appointment start time';

    public function handle()
    {
        $nowUtc = Carbon::now('UTC');

        // Fetch appointments with reminders enabled and not yet sent
        $appointments = CalendarAppointment::where('reminder_enabled', true)
            ->where('status', 'confirmed')
            ->whereNull('reminder_sent_at')
            ->get();

        foreach ($appointments as $appointment) {
            try {
                $calendarTz = $appointment->calendar->timezone_details->name ?? 'UTC';

                // Parse stored UTC start time
                $startTimeUtc = Carbon::parse($appointment->start_time_utc);
                $startTimeCalendarTz = $startTimeUtc->copy()->setTimezone($calendarTz);

                // Reminder time in same calendar timezone
                $reminderTimeCalendarTz = $startTimeCalendarTz
                    ->copy()
                    ->subMinutes($appointment->reminder_before_minutes ?? 30);

                // Convert reminder time back to UTC for comparison
                $reminderTimeUtc = $reminderTimeCalendarTz->copy()->setTimezone('UTC');

                // Send reminder if current time is between reminder time and start time
                if ($nowUtc->greaterThanOrEqualTo($reminderTimeUtc) && $nowUtc->lessThan($startTimeUtc)) {
                    Mail::to($appointment->email)
                        ->send(new AppointmentReminderMail($appointment));

                    $appointment->update(['reminder_sent_at' => Carbon::now('UTC')]);

                    $this->info("Reminder sent to {$appointment->email}");
                }
            } catch (\Exception $e) {
                $this->error("Failed to send reminder to {$appointment->email}: {$e->getMessage()}");
            }
        }

        $this->info('✅ Reminder job executed successfully.');
    }
}
