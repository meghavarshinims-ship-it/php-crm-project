<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('queue:work --stop-when-empty')->withoutOverlapping()->everyMinute();
Schedule::command('whatsapp:refresh-tokens --days=7')->weekly()->withoutOverlapping();

