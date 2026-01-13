<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\SavedRoute;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Http\Resources\SavedRouteResource;

class SavedRouteController extends Controller
{
   public function index(Request $request)
{
    try {
        $lang = $request->get('lang', 'en');
        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);

        $user = auth()->user();
        $query = SavedRoute::with(['stops.contact', 'stops.appointment', 'creator']);

        if ($request->has('route_date')) {
            $query->where('route_date', $request->route_date);
        }

        // Restrict non-admins to their own routes
        // Handle both User (has isAdmin) and Employee (has isSuperAdmin) models
        $isAdmin = false;
        if (method_exists($user, 'isAdmin')) {
            $isAdmin = $user->isAdmin();
        } elseif (method_exists($user, 'isSuperAdmin')) {
            $isAdmin = $user->isSuperAdmin();
        }

        if (!$isAdmin) {
            $query->where('created_by', $user->id);
        } elseif ($request->has('created_by')) {
            $query->where('created_by', $request->created_by);
        }

        $routes = $query->latest()->paginate($request->get('limit', 15));

        return apiResponse(200, "Saved routes retrieved successfully", $routes);
    } catch (\Exception $e) {
        return apiResponse(500, "Failed to retrieve saved routes: " . $e->getMessage());
    }
}

    public function store(Request $request)
    {
        $user = auth()->user();
        $validated = $request->validate([
            'name' => [
                'nullable',
                'string',
                'max:255',
                \Illuminate\Validation\Rule::unique('saved_routes')->where(function ($query) use ($request, $user) {
                    return $query->where('created_by', $user->id)
                                 ->where('route_date', $request->route_date);
                }),
            ],
            'route_date' => 'required|date',
            'total_distance' => 'nullable|numeric',
            'estimated_time' => 'nullable|numeric',
            'stops' => 'required|array|min:1',
            'stops.*.appointment_id' => 'nullable|integer',
            'stops.*.contact_id' => 'nullable|integer',
            'stops.*.stop_order' => 'required|integer',
            'stops.*.latitude' => 'required|numeric',
            'stops.*.longitude' => 'required|numeric',
            'stops.*.meta' => 'nullable',
        ]);

        try {
            return DB::connection('tenant')->transaction(function () use ($validated, $user) {
                
                // Auto-generate name if missing
                if (empty($validated['name'])) {
                    // Check count for today for this user to determine sequence
                    // Using regex to match pattern <Username>-<Sequence>-<Month>-<Day> could be complex due to versioning
                    // Instead, we just count routes created by user on this date
                    $count = SavedRoute::where('created_by', $user->id)
                        ->where('route_date', $validated['route_date'])
                        ->count();
                    
                    $sequence = str_pad($count + 1, 3, '0', STR_PAD_LEFT);
                    $dateStr = date('M-d', strtotime($validated['route_date']));
                    
                    // Determine user name safely (handle User vs Employee models)
                    $userName = $user->name ?? $user->full_name ?? ($user->first_name . ' ' . $user->last_name) ?? 'User';
                    $userName = trim($userName);
                    if (empty($userName)) $userName = 'User';
                    
                    $validated['name'] = "{$userName}-{$sequence}-{$dateStr}";
                }

                // Find latest version if it exists
                $latestVersion = SavedRoute::where('name', $validated['name'])
                    ->where('route_date', $validated['route_date'])
                    ->max('version') ?? 0;

                $route = SavedRoute::create([
                    'name' => $validated['name'],
                    'route_date' => $validated['route_date'],
                    'total_distance' => $validated['total_distance'] ?? 0,
                    'estimated_time' => $validated['estimated_time'] ?? 0,
                    'created_by' => $user->id,
                    'version' => $latestVersion + 1,
                ]);

                foreach ($validated['stops'] as $stopData) {
                    $route->stops()->create($stopData);
                }

                $route->load(['stops.contact', 'stops.appointment', 'creator']);

                return apiResponse(201, "Route saved successfully", new SavedRouteResource($route));
            });
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to save route: " . $e->getMessage());
        }
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
        ]);

        try {
            $route = SavedRoute::findOrFail($id);
            
            // Check permission (optional, but good practice)
            $user = auth()->user();
            /* 
            if ($route->created_by !== $user->id && !$user->isAdmin()) {
                 return apiResponse(403, "unauthorized");
            }
            */

            $route->update([
                'name' => $validated['name']
            ]);

            return apiResponse(200, "Route updated successfully", new SavedRouteResource($route));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update route: " . $e->getMessage());
        }
    }

    public function show($id)
    {
        try {
            $route = SavedRoute::with(['stops.contact', 'stops.appointment', 'creator'])->findOrFail($id);
            return apiResponse(200, "Route retrieved successfully", new SavedRouteResource($route));
        } catch (\Exception $e) {
            return apiResponse(404, "Route not found: " . $e->getMessage());
        }
    }
    
    public function destroy($id)
    {
        try {
            $route = SavedRoute::findOrFail($id);
            $route->delete();
            return apiResponse(200, "Route deleted successfully");
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to delete route: " . $e->getMessage());
        }
    }
}
