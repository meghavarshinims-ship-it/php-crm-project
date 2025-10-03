<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use App\Models\Timezone;

class LocationController extends Controller
{
    /**
     * Get current user's timezone and country based on IP or header.
     */
    public function getUserLocation(Request $request)
    {
        try {
            $country = 'Unknown';

            // 1️⃣ First try from header (frontend can pass X-Timezone)
            $timezone = $request->header('X-Timezone');

            // 2️⃣ Fallback: Detect from IP
            if (!$timezone) {
                $ip = $request->ip();
                $response = Http::get("https://ipapi.co/{$ip}/json/");

                if ($response->ok()) {
                    $data = $response->json();
                    $timezone = $data['timezone'] ?? 'UTC';
                    $country  = $data['country_name'] ?? 'Unknown';
                } else {
                    $timezone = 'UTC';
                    $country  = 'Unknown';
                }
            } else {
                // If timezone is provided, try mapping country
                $response = Http::get("https://worldtimeapi.org/api/timezone/{$timezone}");
                if ($response->ok()) {
                    $country = $response->json()['timezone'] ?? 'Unknown';
                }
            }

            // 3️⃣ Validate timezone against DB
            $timezoneExists = Timezone::where('name', $timezone)->exists();

            if (!$timezoneExists) {
                return response()->json([
                    "code"    => 404,
                    "message" => "Timezone not found in system",
                    "data"    => [
                        "timezone" => $timezone,
                        "country"  => $country
                    ]
                ], 404);
            }

            return response()->json([
                "code"     => 200,
                "message"  => "User location fetched successfully",
                "data"     => [
                    "timezone" => $timezone,
                    "country"  => $country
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
