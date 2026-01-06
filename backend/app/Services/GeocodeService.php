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
    public function getLatLng(string $address): ?array
    {
        $apiKey = config('services.google_maps.api_key');
        $dailyLimit = (int) config('services.google_maps.daily_limit', 2500);

        if (!$apiKey) {
            Log::error("GeocodeService: Google Maps API key is missing.");
            return null; // Or fallback to Nominatim if you want to keep it as backup
        }

        // Check Daily Quota
        $cacheKey = 'google_maps_daily_usage:' . now()->format('Y-m-d');
        $currentUsage = \Illuminate\Support\Facades\Cache::get($cacheKey, 0);

        if ($currentUsage >= $dailyLimit) {
            Log::warning("GeocodeService: Google Maps daily limit reached ({$currentUsage}/{$dailyLimit}). Skipping geocoding.");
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
                    // Increment Usage Only on Success (or attempt, depending on policy. API charges per request)
                    // Google charges per request, so we should increment regardless of status if the request verified. 
                    // But usually, we track 'attempts' that hit the API.
                    \Illuminate\Support\Facades\Cache::increment($cacheKey);

                    $geometry = $data['results'][0]['geometry']['location'];
                    return [
                        'lat' => (float) $geometry['lat'],
                        'lng' => (float) $geometry['lng'],
                    ];
                } elseif (isset($data['status']) && $data['status'] === 'ZERO_RESULTS') {
                    // Valid request, just no data. Count it? Usually yes.
                    \Illuminate\Support\Facades\Cache::increment($cacheKey);
                    Log::warning("GeocodeService: No results found for address: {$address}");
                } else {
                    Log::error("GeocodeService: Google Maps error. Status: {$data['status']}. Message: " . ($data['error_message'] ?? ''));
                }
            } else {
                Log::error("GeocodeService: HTTP Request failed. Status: {$response->status()}");
            }

        } catch (\Exception $e) {
            Log::error("GeocodeService: Exception while geocoding address: {$address}. Error: " . $e->getMessage());
        }

        return null;
    }
}
