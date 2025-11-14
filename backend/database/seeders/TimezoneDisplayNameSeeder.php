<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Timezone;
use Carbon\Carbon;

class TimezoneDisplayNameSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $timezones = Timezone::all();

        foreach ($timezones as $tz) {
            try {
                // Get UTC offset like +05:30, -08:00, etc.
                $offset = Carbon::now($tz->name)->format('P');

                // Build formatted name           Example:
                // Asia/Kolkata (UTC+05:30)
                $tz->display_name = $tz->name . " (UTC{$offset})";

                $tz->save();

            } catch (\Exception $e) {
                \Log::error("Failed processing timezone: {$tz->name}", [
                    'error' => $e->getMessage()
                ]);
            }
        }
    }
}
