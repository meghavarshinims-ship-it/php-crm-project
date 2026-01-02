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
    public function getLatLng(string $address): ?array
    {
        try {
            $response = Http::withHeaders([
                'User-Agent' => config('app.name', 'LaravelApp') . '/1.0'
            ])
            ->when(config('app.env') !== 'production', function ($http) {
                return $http->withoutVerifying();
            })
            ->timeout(10)->get('https://nominatim.openstreetmap.org/search', [
                'q' => $address,
                'format' => 'json',
                'limit' => 1
            ]);

            if ($response->successful()) {
                $data = $response->json();

                if (!empty($data) && isset($data[0]['lat']) && isset($data[0]['lon'])) {
                    return [
                        'lat' => (float) $data[0]['lat'],
                        'lng' => (float) $data[0]['lon'],
                    ];
                }
            }

            // Optional: Fallback to Google Maps if implemented/key provided
            return $this->fallbackToGoogle($address);

        } catch (\Exception $e) {
            Log::error("Geocoding failed for address: {$address}. Error: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Fallback to Google Maps Geocoding API if key is available.
     *
     * @param string $address
     * @return array|null
     */
    protected function fallbackToGoogle(string $address): ?array
    {
        $apiKey = config('services.google.maps_api_key');

        if (!$apiKey) {
            return null;
        }

        try {
            $response = Http::when(config('app.env') !== 'production', function ($http) {
                return $http->withoutVerifying();
            })
            ->get('https://maps.googleapis.com/maps/api/geocode/json', [
                'address' => $address,
                'key' => $apiKey,
            ]);

            if ($response->successful()) {
                $data = $response->json();

                if ($data['status'] === 'OK') {
                    return [
                        'lat' => (float) $data['results'][0]['geometry']['location']['lat'],
                        'lng' => (float) $data['results'][0]['geometry']['location']['lng'],
                    ];
                }
            }
        } catch (\Exception $e) {
            Log::error("Google Geocoding fallback failed: " . $e->getMessage());
        }

        return null;
    }
}
