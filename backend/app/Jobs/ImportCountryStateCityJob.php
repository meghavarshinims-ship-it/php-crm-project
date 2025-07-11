<?php

namespace App\Jobs;

use App\Models\Tenant\Country;
use App\Models\Tenant\State;
use App\Models\Tenant\City;
use Illuminate\Bus\Queueable;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class ImportCountryStateCityJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $databaseName;

    /**
     * Create a new job instance.
     */
    public function __construct($databaseName)
    {
        $this->databaseName = $databaseName;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // 🔧 Set tenant connection's database dynamically
        config(['database.connections.tenant.database' => $this->databaseName]);

        // 🔧 Ensure default connection is tenant
        config(['database.default' => 'tenant']);

        // 🔧 Purge and reconnect to apply new database selection
        DB::purge('tenant');
        DB::reconnect('tenant');

        // ✅ Test DB connection before proceeding
        try {
            DB::connection('tenant')->getPdo();
            \Log::info('✅ Connected to tenant database: ' . $this->databaseName);
        } catch (\Exception $e) {
            \Log::error('❌ Failed to connect to tenant database: ' . $this->databaseName . ' | Error: ' . $e->getMessage());
            return;
        }

        // 🔧 Increase execution time if needed
        ini_set('max_execution_time', 300);

        // 📝 Countries to import
        $countries = [
            [
                'name' => 'India',
                'iso_code' => 'IN',
            ],
        ];

        foreach ($countries as $countryData) {
            $country = Country::firstOrCreate(
                ['name' => $countryData['name']],
                ['iso_code' => $countryData['iso_code']]
            );

            $response = Http::timeout(30)->post('https://countriesnow.space/api/v0.1/countries/states', [
                'country' => $countryData['name'],
            ]);

            if ($response->failed()) {
                \Log::error('❌ Failed to fetch states for ' . $countryData['name']);
                continue;
            }

            $statesData = $response->json('data.states');

            foreach ($statesData as $stateItem) {
                $state = State::firstOrCreate(
                    [
                        'country_id' => $country->id,
                        'name' => $stateItem['name'],
                    ],
                    [
                        'iso_code' => null,
                    ]
                );

                $cityResponse = Http::timeout(30)->post('https://countriesnow.space/api/v0.1/countries/state/cities', [
                    'country' => $countryData['name'],
                    'state' => $stateItem['name'],
                ]);

                if ($cityResponse->failed()) {
                    \Log::error('❌ Failed to fetch cities for state: ' . $stateItem['name']);
                    continue;
                }

                $cities = $cityResponse->json('data');

                if (is_array($cities)) {
                    foreach ($cities as $cityName) {
                        City::firstOrCreate([
                            'state_id' => $state->id,
                            'name' => $cityName,
                        ]);
                    }
                }
            }
        }

        \Log::info('🎉 Country, State, City import completed for tenant database: ' . $this->databaseName);
    }
}
