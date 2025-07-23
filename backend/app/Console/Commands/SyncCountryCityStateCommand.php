<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use App\Models\Country;
use App\Models\State;
use App\Models\City;

class SyncCountryCityStateCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'sync-country-city-state';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fetch countries, states, and cities and insert them into the master mysql database';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🚀 Starting country, state, city sync...');

        // 🔧 Increase execution time limit
        ini_set('max_execution_time', 600); // 10 minutes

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

            $this->info('✅ Imported country: ' . $country->name);

            $response = Http::timeout(30)->post('https://countriesnow.space/api/v0.1/countries/states', [
                'country' => $countryData['name'],
            ]);

            if ($response->failed()) {
                $this->error('❌ Failed to fetch states for ' . $countryData['name']);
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

                $this->info('  🔄 Imported state: ' . $state->name);

                $cityResponse = Http::timeout(30)->post('https://countriesnow.space/api/v0.1/countries/state/cities', [
                    'country' => $countryData['name'],
                    'state' => $stateItem['name'],
                ]);

                if ($cityResponse->failed()) {
                    $this->error('❌ Failed to fetch cities for state: ' . $stateItem['name']);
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

                    $this->info('    🏙️ Imported ' . count($cities) . ' cities for state: ' . $state->name);
                }
            }
        }

        $this->info('🎉 Country, State, City import completed successfully!');
    }
}
