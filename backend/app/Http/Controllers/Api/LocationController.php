<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use App\Models\Timezone;
use App\Models\Country;

class LocationController extends Controller
{
    /**
     * Get current user's timezone and country based on IP or header.
     */
    public function getUserLocation(Request $request)
    {
        try {
            $countryName = 'Unknown';
            $timezoneName = null;

            // 1️⃣ Try from header
            $timezoneName = $request->header('X-Timezone');

            // 2️⃣ Fallback: Detect from IP
            if (!$timezoneName) {
                $ip = $request->ip();
                $response = Http::get("https://ipapi.co/{$ip}/json/");

                if ($response->ok()) {
                    $data = $response->json();
                    $timezoneName = $data['timezone'] ?? 'UTC';
                    $countryName  = $data['country_name'] ?? 'Unknown';
                } else {
                    $timezoneName = 'UTC';
                    $countryName  = 'Unknown';
                }
            } else {
                // If timezone is provided, try mapping country
                $response = Http::get("https://worldtimeapi.org/api/timezone/{$timezoneName}");
                if ($response->ok()) {
                    $countryName = $response->json()['timezone'] ?? 'Unknown';
                }
            }

            // 3️⃣ Validate timezone from DB
            $timezone = Timezone::where('name', $timezoneName)->first();

            // 4️⃣ Validate country from DB
            $country = Country::where('name', $countryName)->first();

            return response()->json([
                "code"    => 200,
                "message" => "User location fetched successfully",
                "data"    => [
                    "timezone" => $timezone ? [
                        "id"   => $timezone->id,
                        "name" => $timezone->name,
                    ] : [
                        "id"   => null,
                        "name" => $timezoneName,
                    ],
                    "country" => $country ? [
                        "id"       => $country->id,
                        "name"     => $country->name,
                        "iso_code" => $country->iso_code,
                    ] : [
                        "id"       => null,
                        "name"     => $countryName,
                        "iso_code" => null,
                    ],
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                "code"    => 500,
                "message" => "Failed to fetch user location",
                "error"   => $e->getMessage()
            ], 500);
        }
    }
}
