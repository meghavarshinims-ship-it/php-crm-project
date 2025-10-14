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
                if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.') ) {
                        // Get your public IP for accurate location
                        $ipResponse = \Illuminate\Support\Facades\Http::timeout(5)->get('https://api.ipify.org?format=json');
                        if ($ipResponse->ok()) {
                            $ip = $ipResponse->json()['ip'] ?? $ip;
                        } else {
                            // fallback to machine’s LAN IP
                            $ip = getHostByName(getHostName());
                        }
                }
                $response = getLocationDetailsBasesOnIP($ip);
                
                $timezoneName = $response['timezone'] ?? 'UTC';
                $countryName = $response['country'] ?? 'India';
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
