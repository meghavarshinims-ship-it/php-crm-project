<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use App\Models\Country;
use App\Models\State;
use App\Models\City;

class SyncCountryCityStateCommand extends Command
{
    protected $signature = 'sync-country-city-state {--country= : Specific country name to sync}';
    protected $description = 'Fetch countries, states, and cities and insert them into the master MySQL database';

    public function handle()
    {
        $countryFilter = $this->option('country');
        $this->info('🚀 Starting country, state, city sync' . ($countryFilter ? " for: {$countryFilter}" : "...") );

        ini_set('max_execution_time', 0); // unlimited execution time

        // Step 1: Import all countries first (or filtered)
        $this->info('📦 Step 1: Importing countries...');
        $countries = $this->importCountries($countryFilter);
        
        if (empty($countries)) {
            $this->error('❌ No countries found or failed to fetch countries');
            return;
        }

        // Step 2: Import all states for all countries
        $this->info('📦 Step 2: Importing states...');
        $this->importStates($countries);

        // Step 3: Import all cities for all states
        $this->info('📦 Step 3: Importing cities...');
        $this->importCities($countries);

        $this->info('🎉 Sync completed successfully!');
    }


    protected function importCountries($filter = null)
    {
        $response = Http::timeout(120)
            ->when(config('app.env') !== 'production', function ($http) {
                return $http->withoutVerifying();
            })
            ->get('https://countriesnow.space/api/v0.1/countries/iso');

        if ($response->failed()) {
            $this->error('❌ Failed to fetch countries');
            return [];
        }

        $countriesData = $response->json('data');
        $importedCountries = [];

        foreach ($countriesData as $countryData) {
            // Apply filter if provided
            if ($filter && strtolower($countryData['name']) !== strtolower($filter)) {
                continue;
            }

            try {
                // Check if country already exists
                $country = Country::where('name', $countryData['name'])->first();
                
                if (!$country) {
                    $country = Country::create([
                        'name' => $countryData['name'],
                        'iso_code' => $countryData['Iso2'] ?? null,
                    ]);
                    $this->info('✅ Imported country: ' . $country->name);
                } else {
                    $this->info('ℹ️ Country already exists: ' . $country->name);
                }
                
                $importedCountries[$countryData['name']] = $country;
                
            } catch (\Exception $e) {
                $this->error('❌ Failed to import country: ' . $countryData['name'] . ' - ' . $e->getMessage());
            }
        }

        return $importedCountries;
    }


    protected function importStates($countries)
    {
        $totalCountries = count($countries);
        $processed = 0;

        foreach ($countries as $countryName => $country) {
            $processed++;
            $this->info("🌍 Processing states for: {$countryName} ({$processed}/{$totalCountries})");

            try {
                $stateResponse = Http::timeout(120)
                    ->when(config('app.env') !== 'production', function ($http) {
                        return $http->withoutVerifying();
                    })
                    ->post('https://countriesnow.space/api/v0.1/countries/states', [
                        'country' => $countryName,
                    ]);

                if ($stateResponse->failed()) {
                    $this->error('❌ Failed to fetch states for ' . $countryName);
                    continue;
                }

                $statesData = $stateResponse->json('data.states') ?? [];

                foreach ($statesData as $stateItem) {
                    // Check if state already exists
                    $state = State::where('country_id', $country->id)
                                ->where('name', $stateItem['name'])
                                ->first();

                    if (!$state) {
                        $state = State::create([
                            'country_id' => $country->id,
                            'name' => $stateItem['name'],
                            'iso_code' => null,
                        ]);
                        $this->info('  ✅ Imported state: ' . $state->name);
                    } else {
                        $this->info('  ℹ️ State already exists: ' . $state->name);
                    }
                }

                // Add a small delay to avoid overwhelming the API
                usleep(500000); // 0.5 seconds

            } catch (\Exception $e) {
                $this->error('❌ Failed to process states for: ' . $countryName . ' - ' . $e->getMessage());
                continue;
            }
        }
    }

    protected function importCities($countries)
    {
        $totalCountries = count($countries);
        $processed = 0;

        foreach ($countries as $countryName => $country) {
            $processed++;
            $this->info("🌍 Processing cities for: {$countryName} ({$processed}/{$totalCountries})");

            try {
                // First get all states for this country
                $states = State::where('country_id', $country->id)->get();
                
                if ($states->isEmpty()) {
                    $this->info("  ℹ️ No states found for {$countryName}, skipping cities");
                    continue;
                }

                $totalStates = count($states);
                $stateProcessed = 0;

                foreach ($states as $state) {
                    $stateProcessed++;
                    $this->info("  🔄 Processing cities for state: {$state->name} ({$stateProcessed}/{$totalStates})");

                    try {
                        $cityResponse = Http::timeout(120)
                            ->when(config('app.env') !== 'production', function ($http) {
                                return $http->withoutVerifying();
                            })
                            ->post('https://countriesnow.space/api/v0.1/countries/state/cities', [
                                'country' => $countryName,
                                'state' => $state->name,
                            ]);

                        if ($cityResponse->failed()) {
                            $this->error('    ❌ Failed to fetch cities for state: ' . $state->name);
                            continue;
                        }

                        $cities = $cityResponse->json('data') ?? [];

                        if (is_array($cities) && !empty($cities)) {
                            $batchSize = 100;
                            $chunks = array_chunk($cities, $batchSize);
                            $totalImported = 0;

                            foreach ($chunks as $chunk) {
                                $citiesToInsert = [];
                                
                                foreach ($chunk as $cityName) {
                                    // Check if city already exists
                                    $existingCity = City::where('state_id', $state->id)
                                                      ->where('name', $cityName)
                                                      ->first();

                                    if (!$existingCity) {
                                        $citiesToInsert[] = [
                                            'state_id' => $state->id,
                                            'name' => $cityName,
                                            'created_at' => now(),
                                            'updated_at' => now(),
                                        ];
                                    }
                                }

                                if (!empty($citiesToInsert)) {
                                    City::insert($citiesToInsert);
                                    $totalImported += count($citiesToInsert);
                                    $this->info("      ✅ Imported batch of " . count($citiesToInsert) . " cities");
                                }
                            }

                            $this->info("    🏙️ Total cities imported for {$state->name}: {$totalImported}");
                        } else {
                            $this->info("    ℹ️ No cities found for state: {$state->name}");
                        }

                        // Add a small delay to avoid overwhelming the API
                        usleep(300000); // 0.3 seconds

                    } catch (\Exception $e) {
                        $this->error('    ❌ Failed to process cities for state: ' . $state->name . ' - ' . $e->getMessage());
                        // Log::error('Failed to process cities for state: ' . $state->name, [
                        //     'country' => $countryName,
                        //     'error' => $e->getMessage()
                        // ]);
                        continue;
                    }
                }

            } catch (\Exception $e) {
                $this->error('❌ Failed to process cities for country: ' . $countryName . ' - ' . $e->getMessage());
                // Log::error('Failed to process cities for country: ' . $countryName, ['error' => $e->getMessage()]);
                continue;
            }
        }
    }
}
