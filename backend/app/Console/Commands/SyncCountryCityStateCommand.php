<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use App\Models\Country;
use App\Models\State;
use App\Models\City;

class SyncCountryCityStateCommand extends Command
{
    protected $signature = 'sync-country-city-state';
    protected $description = 'Fetch countries, states, and cities and insert them into the master MySQL database (fresh import)';

    public function handle()
    {
        $this->info('🚀 Starting fresh country, state, city sync...');

        ini_set('max_execution_time', 0); // unlimited execution time

        // 🔹 Truncate existing data
        // City::truncate();
        // State::truncate();
        // Country::truncate();
        // $this->info('🗑️ Existing data truncated');

        // 🔹 Fetch all countries
        $response = Http::timeout(60)->get('https://countriesnow.space/api/v0.1/countries/iso');

        if ($response->failed()) {
            $this->error('❌ Failed to fetch countries');
            return;
        }

        $countriesData = $response->json('data');

        foreach ($countriesData as $countryData) {
            $country = Country::where("name", "India")->first();
            if ($country) {
                continue;
            }
            // For checking country it's for existing data if we are resetting means we have to command the country check code

            $country = Country::create([
                'name' => $countryData['name'],
                'iso_code' => $countryData['Iso2'] ?? null,
            ]);

            $this->info('✅ Imported country: ' . $country->name);

            // 🔹 Fetch states of this country
            $stateResponse = Http::timeout(60)->post('https://countriesnow.space/api/v0.1/countries/states', [
                'country' => $countryData['name'],
            ]);

            if ($stateResponse->failed()) {
                $this->error('❌ Failed to fetch states for ' . $countryData['name']);
                continue;
            }

            $statesData = $stateResponse->json('data.states') ?? [];

            foreach ($statesData as $stateItem) {
                $state = State::create([
                    'country_id' => $country->id,
                    'name' => $stateItem['name'],
                    'iso_code' => null,
                ]);

                $this->info('  🔄 Imported state: ' . $state->name);

                // 🔹 Fetch cities of this state
                $cityResponse = Http::timeout(60)->post('https://countriesnow.space/api/v0.1/countries/state/cities', [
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
                        City::create([
                            'state_id' => $state->id,
                            'name' => $cityName,
                        ]);
                    }

                    $this->info('    🏙️ Imported ' . count($cities) . ' cities for state: ' . $state->name);
                }
            }
        }

        $this->info('🎉 Fresh Country, State, City import completed successfully!');
    }
}
