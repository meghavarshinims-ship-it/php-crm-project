<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Contact;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GeocodedContactsController extends Controller
{
    /**
     * Get contacts with valid geocoded coordinates.
     * Supports searching by address, city, or name.
     */
    public function index(Request $request)
    {
        $query = $request->get('q', '');
        $limit = $request->get('limit', 20);
        $userLat = $request->get('lat');
        $userLng = $request->get('lng');

        // Base query: only contacts with valid geocoded coordinates
        $contactsQuery = Contact::query()
            ->where('record_status', 1)
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->where('latitude', '!=', 0)
            ->where('longitude', '!=', 0)
            ->where('geo_status', 'success');

        // Apply search filter if provided
        $matchingCityIds = [];
        $matchingStateIds = [];
        $allGeocodedCount = 0;
        
        if (!empty($query)) {
            $searchTerm = '%' . strtolower($query) . '%';
            
            // Search for matching city IDs from the master database
            $matchingCityIds = DB::connection('mysql')
                ->table('cities')
                ->whereRaw('LOWER(name) LIKE ?', [$searchTerm])
                ->pluck('id')
                ->toArray();

            // Search for matching state IDs from the master database
            $matchingStateIds = DB::connection('mysql')
                ->table('states')
                ->whereRaw('LOWER(name) LIKE ?', [$searchTerm])
                ->pluck('id')
                ->toArray();

            $contactsQuery->where(function ($q) use ($searchTerm, $matchingCityIds, $matchingStateIds) {
                $q->whereRaw('LOWER(address) LIKE ?', [$searchTerm])
                  ->orWhereRaw('LOWER(first_name) LIKE ?', [$searchTerm])
                  ->orWhereRaw('LOWER(last_name) LIKE ?', [$searchTerm])
                  ->orWhereRaw("LOWER(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))) LIKE ?", [$searchTerm])
                  ->orWhereRaw('LOWER(zip_code) LIKE ?', [$searchTerm]);
                
                // Also match by city_id if matching cities found
                if (!empty($matchingCityIds)) {
                    $q->orWhereIn('city_id', $matchingCityIds);
                }
                
                // Also match by state_id if matching states found
                if (!empty($matchingStateIds)) {
                    $q->orWhereIn('state_id', $matchingStateIds);
                }
            });
        }
        
        // Debug: count all geocoded contacts
        $allGeocodedCount = Contact::query()
            ->where('record_status', 1)
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->where('latitude', '!=', 0)
            ->where('longitude', '!=', 0)
            ->where('geo_status', 'success')
            ->count();

        // If user coordinates provided, calculate distance and order by it
        if ($userLat && $userLng) {
            // Haversine formula for distance calculation in kilometers
            $haversine = "(6371 * acos(
                cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) +
                sin(radians(?)) * sin(radians(latitude))
            ))";
            
            $contactsQuery->selectRaw("*, $haversine AS distance", [$userLat, $userLng, $userLat])
                          ->orderBy('distance', 'asc');
        } else {
            $contactsQuery->orderBy('updated_at', 'desc');
        }

        $contacts = $contactsQuery->limit($limit)->get();

        // Get city names from master database for the contacts
        $cityIds = $contacts->pluck('city_id')->filter()->unique()->toArray();
        $cityNames = [];
        if (!empty($cityIds)) {
            $cityNames = DB::connection('mysql')
                ->table('cities')
                ->whereIn('id', $cityIds)
                ->pluck('name', 'id')
                ->toArray();
        }

        // Transform to include distance if calculated
        $result = $contacts->map(function ($contact) use ($cityNames) {
            $data = [
                'id' => $contact->id,
                'first_name' => $contact->first_name,
                'last_name' => $contact->last_name,
                'full_name' => trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? '')),
                'email' => $contact->email,
                'phone_no' => $contact->phone_no,
                'address' => $contact->address,
                'latitude' => $contact->latitude,
                'longitude' => $contact->longitude,
                'geo_status' => $contact->geo_status,
                'city' => $cityNames[$contact->city_id] ?? null,
                'city_id' => $contact->city_id,
                'type' => 'contact',
            ];

            // Include calculated distance if available
            if (isset($contact->distance)) {
                $data['distance'] = round($contact->distance, 2);
            }

            return $data;
        });

        return response()->json([
            'data' => $result,
            'meta' => [
                'total' => $contacts->count(),
                'query' => $query,
                'debug' => [
                    'matching_city_ids' => $matchingCityIds,
                    'matching_state_ids' => $matchingStateIds,
                    'all_geocoded_count' => $allGeocodedCount,
                ]
            ]
        ]);
    }
}
