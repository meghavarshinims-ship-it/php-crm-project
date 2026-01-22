<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeocodeService
{
    /**
     * Get latitude and longitude for a given address using Nominatim (OpenStreetMap).
     *
     * @param string $address
     * @return array|null ['lat' => float, 'lng' => float] or null on failure
     */
    /**
     * Get latitude and longitude for a given address using Google Maps API.
     * Incorporates daily quota management.
     *
     * @param string $address
     * @return array|null ['lat' => float, 'lng' => float] or null on failure
     */
    /**
     * Get latitude and longitude for a given address using Google Maps API.
     * Incorporates daily quota management and result validation.
     * 
     * @param string $address
     * @param array $expectedContext ['country_code' => 'US', 'state' => 'CA', 'zip' => '90210']
     * @return array|null ['lat' => float, 'lng' => float] or null on failure/mismatch
     */
    public function getLatLng(string $address, array $options = []): ?array
    {
        // Try to get tenant-specific key first
        $tenantApiKey = \App\Models\Tenant\Integration::getValue(\App\Models\Tenant\Integration::PROVIDER_GOOGLE_MAPS, 'api_key');
        $systemApiKey = config('services.google_maps.api_key');

        $apiKey = $tenantApiKey ?: $systemApiKey;
        $usingSystemKey = empty($tenantApiKey) && !empty($systemApiKey);
        
        $dailyLimit = (int) config('services.google_maps.daily_limit', 2500);

        if (!$apiKey) {
             // Fallback to Nominatim (OpenStreetMap) if no Google Key
             return $this->getLatLngNominatim($address);
        }

        // Check Daily Quota (Only for System Key)
        $cacheKey = 'google_maps_daily_usage:' . now()->format('Y-m-d');
        
        if ($usingSystemKey) {
            $currentUsage = \Illuminate\Support\Facades\Cache::store('central')->get($cacheKey, 0);

            if ($currentUsage >= $dailyLimit) {
                Log::warning("GeocodeService: Google Maps daily limit reached ({$currentUsage}/{$dailyLimit}). Skipping.");
                return null;
            }
        }

        try {
            $response = Http::timeout(10)
                ->when(config('app.env') !== 'production', function ($http) {
                    return $http->withoutVerifying();
                })
                ->get('https://maps.googleapis.com/maps/api/geocode/json', [
                    'address' => $address,
                    'key' => $apiKey,
                ]);

            if ($response->successful()) {
                $data = $response->json();

                if (isset($data['status']) && $data['status'] === 'OK') {
                    if ($usingSystemKey) {
                        \Illuminate\Support\Facades\Cache::store('central')->increment($cacheKey);
                    }
                    
                    $result = $data['results'][0];
                    
                    // --- Validation Logic ---

                    // 1. Check Location Type (Accuracy)
                    $locationType = $result['geometry']['location_type'] ?? '';
                    $allowedLocationTypes = $options['allowed_location_types'] ?? ['ROOFTOP', 'RANGE_INTERPOLATED', 'GEOMETRIC_CENTER', 'APPROXIMATE'];
                    
                    if (!in_array($locationType, $allowedLocationTypes)) {
                        Log::info("GeocodeService: Rejected '{$locationType}' for address: {$address}. Allowed: " . implode(',', $allowedLocationTypes));
                        return null;
                    }

                    // 2. Check Result Types (Usage e.g. 'locality' vs 'postal_code')
                    if (!empty($options['required_result_type_any'])) {
                        $hasRequiredType = !empty(array_intersect($result['types'], $options['required_result_type_any']));
                        if (!$hasRequiredType) {
                            Log::info("GeocodeService: Rejected. Missing required type (" . implode(',', $options['required_result_type_any']) . "). Found: " . implode(',', $result['types']));
                            return null;
                        }
                    }

                    if (!empty($options['excluded_result_types'])) {
                        $hasExcludedType = !empty(array_intersect($result['types'], $options['excluded_result_types']));
                        if ($hasExcludedType) {
                            Log::info("GeocodeService: Rejected. Contains excluded type found (" . implode(',', $options['excluded_result_types']) . ").");
                            return null;
                        }
                    }

                    // 3. Validation: Check Context (Country, State, Zip)
                    $expectedContext = $options['context'] ?? [];
                    if (!empty($expectedContext)) {
                        if (!$this->validateResultComponents($result['address_components'], $expectedContext)) {
                            Log::warning("GeocodeService: Context mismatch for address: {$address}.");
                            return null;
                        }
                    }

                    $geometry = $result['geometry']['location'];
                    return [
                        'lat' => (float) $geometry['lat'],
                        'lng' => (float) $geometry['lng'],
                    ];

                } elseif (isset($data['status']) && $data['status'] === 'ZERO_RESULTS') {
                    if ($usingSystemKey) {
                        \Illuminate\Support\Facades\Cache::store('central')->increment($cacheKey);
                    }
                    Log::warning("GeocodeService: No results found for address: {$address}");
                } else {
                    Log::error("GeocodeService: Google Maps error. Status: {$data['status']}.");
                }
            } else {
                Log::error("GeocodeService: HTTP Request failed. Status: {$response->status()}");
            }

        } catch (\Exception $e) {
            Log::error("GeocodeService: Exception: " . $e->getMessage());
        }

        return null;
    }

    /**
     * Validate the address components against expected values.
     */
    protected function validateResultComponents(array $components, array $context): bool
    {
        // Flatten components for easier searching
        $componentMap = [];
        foreach ($components as $comp) {
            foreach ($comp['types'] as $type) {
                $componentMap[$type] = $comp;
            }
        }

        // Check Country (ISO Code)
        if (!empty($context['country_code'])) {
            $countryComp = $componentMap['country'] ?? null;
            if (!$countryComp || strtoupper($countryComp['short_name']) !== strtoupper($context['country_code'])) {
                Log::info("GeocodeService: Country mismatch. Expected {$context['country_code']}, found " . ($countryComp['short_name'] ?? 'null'));
                return false;
            }
        }

        // Check State (Administrative Area Level 1)
        if (!empty($context['state_name'])) {
            $stateComp = $componentMap['administrative_area_level_1'] ?? null;
            if (!$stateComp) {
                 Log::info("GeocodeService: State component missing in result.");
                 return false;
            }
            
            // Loose matching for State
            $match = (strcasecmp($stateComp['long_name'], $context['state_name']) === 0) || 
                     (strcasecmp($stateComp['short_name'], $context['state_name']) === 0) ||
                     (str_contains(strtolower($stateComp['long_name']), strtolower($context['state_name']))); // Relaxed check
            
            if (!$match) {
                Log::info("GeocodeService: State mismatch. Expected '{$context['state_name']}', found '{$stateComp['long_name']}' / '{$stateComp['short_name']}'");
                return false;
            }
        }

        // Check Zip Code
        if (!empty($context['zip'])) {
            $zipComp = $componentMap['postal_code'] ?? null;
            // Strict-ish checking
            if (!$zipComp) {
                 Log::info("GeocodeService: ZIP component missing in result.");
                 return false;
            }
            // Check if matches start
            if (!str_starts_with($zipComp['short_name'], $context['zip']) && !str_starts_with($context['zip'], $zipComp['short_name'])) {
                 Log::info("GeocodeService: ZIP mismatch. Expected '{$context['zip']}', found '{$zipComp['short_name']}'");
                 return false; 
            }
        }

        return true;
    }


    /**
     * Get latitude and longitude using Nominatim (OpenStreetMap).
     *
     * @param string $address
     * @return array|null
     */
    public function getLatLngNominatim(string $address): ?array
    {
        try {
            $response = Http::withHeaders([
                'User-Agent' => config('app.name', 'Laravel') . ' Geocoding/1.0'
            ])
            ->timeout(10)
            ->get('https://nominatim.openstreetmap.org/search', [
                'q' => $address,
                'format' => 'json',
                'limit' => 1
            ]);

            if ($response->successful()) {
                $data = $response->json();
                
                if (!empty($data) && isset($data[0])) {
                    $result = $data[0];
                    return [
                        'lat' => (float) $result['lat'],
                        'lng' => (float) $result['lon']
                    ];
                } else {
                    Log::info("GeocodeService (Nominatim): No results for address: {$address}");
                }
            } else {
                Log::error("GeocodeService (Nominatim): Request failed. Status: {$response->status()}");
            }
        } catch (\Exception $e) {
            Log::error("GeocodeService (Nominatim): Exception: " . $e->getMessage());
        }

        return null;
    }
}
