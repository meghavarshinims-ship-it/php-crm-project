<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('queue:work --stop-when-empty')->withoutOverlapping()->everyMinute();

Schedule::command('outlook:renew-subscriptions')->withoutOverlapping()->daily();
Schedule::command('appointments:send-reminders')->withoutOverlapping()->everyMinute();
Schedule::command('process-import-contact-jobs')->withoutOverlapping()->everyFiveMinutes();
Schedule::command('process-import-employee-jobs')->withoutOverlapping()->everyFiveMinutes(); //Comment 
Schedule::command('process-import-opportunity-jobs')->withoutOverlapping()->everyFiveMinutes(); //Comment 
Schedule::command('process:ai-mail-summary')->withoutOverlapping()->everyMinute();
Schedule::command('process-contact-upload-jobs')->withoutOverlapping()->everyFiveMinutes();
Schedule::command('imap:sync-communications')->withoutOverlapping()->everyTwoMinutes();
Schedule::command('leads:process')->withoutOverlapping()->everyFiveMinutes();