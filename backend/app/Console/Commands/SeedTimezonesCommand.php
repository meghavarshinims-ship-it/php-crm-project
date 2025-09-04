<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Timezone;
use DateTimeZone;
use Illuminate\Support\Facades\DB;

class SeedTimezonesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'seed:timezones';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Seed all PHP supported timezones into the timezones table';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("Seeding timezones...");

        // Get all identifiers
        $timezones = DateTimeZone::listIdentifiers();

        DB::transaction(function () use ($timezones) {
            foreach ($timezones as $tz) {
                Timezone::firstOrCreate([
                    'name' => $tz
                ]);
            }
        });

        $this->info("✅ Timezones seeded successfully. Total inserted: " . count($timezones));
    }
}
