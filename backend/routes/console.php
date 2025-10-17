<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('queue:work --stop-when-empty')->withoutOverlapping()->everyMinute();

Schedule::command('outlook:renew-subscriptions')->withoutOverlapping()->daily();
Schedule::command('appointments:send-reminders')->withoutOverlapping()->everyMinute();
Schedule::command('outlook:renew-subscriptions')->withoutOverlapping()->everyFifteenMinutes();