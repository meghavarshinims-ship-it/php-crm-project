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
    public function getLatLng(string $address, array $expectedContext = []): ?array
    {
        $apiKey = config('services.google_maps.api_key');
        $dailyLimit = (int) config('services.google_maps.daily_limit', 2500);

        if (!$apiKey) {
            Log::error("GeocodeService: Google Maps API key is missing.");
            return null;
        }

        // Check Daily Quota
        $cacheKey = 'google_maps_daily_usage:' . now()->format('Y-m-d');
        $currentUsage = \Illuminate\Support\Facades\Cache::get($cacheKey, 0);

        if ($currentUsage >= $dailyLimit) {
            Log::warning("GeocodeService: Google Maps daily limit reached ({$currentUsage}/{$dailyLimit}). Skipping.");
            return null;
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
                    \Illuminate\Support\Facades\Cache::increment($cacheKey);
                    
                    $result = $data['results'][0];
                    
                    // 1. Validation: Check Confidence Level
                    $locationType = $result['geometry']['location_type'] ?? '';
                    // Acceptable types: ROOFTOP, RANGE_INTERPOLATED. 
                    // GEOMETRIC_CENTER is acceptable if we are not looking for a specific house number, or as a fallback.
                    // APPROXIMATE usually means city/zip level only. 
                    
                    $validLocationTypes = ['ROOFTOP', 'RANGE_INTERPOLATED', 'GEOMETRIC_CENTER'];
                    if (!in_array($locationType, $validLocationTypes)) {
                        Log::info("GeocodeService: Low confidence match ({$locationType}) for address: {$address}. Rejecting.");
                        return null;
                    }

                    // 2. Validation: Check Context (Country, State, Zip)
                    if (!empty($expectedContext)) {
                        if (!$this->validateResultComponents($result['address_components'], $expectedContext)) {
                            Log::warning("GeocodeService: Mismatch detected for address: {$address}. Expected context: " . json_encode($expectedContext));
                            return null;
                        }
                    }

                    $geometry = $result['geometry']['location'];
                    return [
                        'lat' => (float) $geometry['lat'],
                        'lng' => (float) $geometry['lng'],
                    ];

                } elseif (isset($data['status']) && $data['status'] === 'ZERO_RESULTS') {
                    \Illuminate\Support\Facades\Cache::increment($cacheKey);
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
                return false;
            }
        }

        // Check State (Administrative Area Level 1)
        if (!empty($context['state_name'])) {
            $stateComp = $componentMap['administrative_area_level_1'] ?? null;
            // Compare Name or Short Name (e.g. California vs CA)
            if (!$stateComp) return false;
            
            $match = (strcasecmp($stateComp['long_name'], $context['state_name']) === 0) || 
                     (strcasecmp($stateComp['short_name'], $context['state_name']) === 0);
            
            if (!$match) return false;
        }

        // Check Zip Code
        if (!empty($context['zip'])) {
            $zipComp = $componentMap['postal_code'] ?? null;
            // Simple check: start with. (Some US zips have +4 suffix in response or request)
            if (!$zipComp || !str_starts_with($zipComp['short_name'], $context['zip']) && !str_starts_with($context['zip'], $zipComp['short_name'])) {
                return false; 
            }
        }

        return true;
    }
}
