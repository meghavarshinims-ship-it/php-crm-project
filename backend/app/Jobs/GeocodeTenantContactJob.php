<?php

namespace App\Jobs;

use App\Models\Company;
use App\Models\Tenant\Contact;
use App\Services\GeocodeService;
use App\Services\TenantService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class GeocodeTenantContactJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $companyId;
    protected $contactId;

    /**
     * Create a new job instance.
     */
    public function __construct($companyId, $contactId)
    {
        $this->companyId = $companyId;
        $this->contactId = $contactId;
    }

    /**
     * Execute the job.
     */
    public function handle(TenantService $tenantService, GeocodeService $geocodeService)
    {
        $company = Company::find($this->companyId);
        if (!$company) {
            Log::error("GeocodeTenantContactJob: Company not found. ID: {$this->companyId}");
            return;
        }

        try {
            // Switch to tenant database
            DB::purge('tenant');
            $tenantService->switchToTenantDatabase($company);
            DB::reconnect('tenant');

            $contact = Contact::with(['country', 'state', 'city'])->find($this->contactId);
            if (!$contact) {
                // Log::error("GeocodeTenantContactJob: Contact not found. ID: {$this->contactId}");
                return;
            }

            // Extract Data
            $addressLine1 = $contact->address;
            $zip = $contact->zip_code;
            
            // Handle Relation vs String fallback
            $cityVal = $contact->city?->name ?? $contact->city_id; 
            // Often custom inputs might be stored directly if ID is null, assuming logic elsewhere handles this.
            // If strictly relation-based:
            if (!$cityVal && is_string($contact->city_id)) $cityVal = $contact->city_id; // Just in case it's a string column in some setups, but usually integer.
            // Let's assume standard behavior:
            $cityName = $contact->city?->name ?? (is_string($contact->city) ? $contact->city : null); // Adjust based on actual model if needed, but safe fallback
            // Re-reading original file: $contact->city?->name ?? $contact->city_id
            $cityName = $contact->city?->name ?? $contact->city_id;
            
            $stateName = $contact->state?->name ?? $contact->state_id;
            $countryName = $contact->country?->name ?? $contact->country_id;
            $countryCode = $contact->country?->iso_code ?? $contact->country?->code; // Important for context

            // Context for Validation
            $context = [];
            if ($countryCode) $context['country_code'] = $countryCode;
            if ($stateName) $context['state_name'] = $stateName;

            // --- STEP 1: Full Address + ZIP (Priority) ---
            $step1Success = false;
            if (!empty($addressLine1) && !empty($zip)) {
                $fullQueryParts = array_filter([$addressLine1, $cityName, $stateName, $zip, $countryName]);
                $fullquery = implode(', ', $fullQueryParts);
                
                // Add ZIP to context for strict check
                $step1Context = $context;
                $step1Context['zip'] = $zip;

                $coords = $geocodeService->getLatLng($fullquery, [
                    'allowed_location_types' => ['ROOFTOP', 'RANGE_INTERPOLATED', 'EXACT', 'HIGH'], // Google uses ROOFTOP/RANGE_INTERPOLATED
                    'context' => $step1Context
                ]);

                if ($coords) {
                    $contact->update([
                        'latitude' => $coords['lat'],
                        'longitude' => $coords['lng'],
                        'geo_status' => 'success'
                    ]);
                    $step1Success = true;
                    Log::info("GeocodeTenantContactJob: Step 1 (Full Address) Success for ID: {$contact->id}");
                }
            }

            if ($step1Success) return;

            // --- STEP 2: City Fallback (Level 2) ---
            // "If invalid -> DO NOT SAVE -> go to Step 3 (Step 2 here)"
            // Query: [city], [state], [country]
            
            // Only proceed if we have at least City and Country (State highly recommended)
            if (!empty($cityName) && !empty($countryName)) {
                $fallbackQueryParts = array_filter([$cityName, $stateName, $countryName]);
                $fallbackQuery = implode(', ', $fallbackQueryParts);

                // Validation Rules for Fallback
                $coords = $geocodeService->getLatLng($fallbackQuery, [
                    // City level can be APPROXIMATE or GEOMETRIC_CENTER
                    'allowed_location_types' => ['ROOFTOP', 'RANGE_INTERPOLATED', 'GEOMETRIC_CENTER', 'APPROXIMATE'],
                    // Reject 'postal_code' type results (important rejection rule)
                    'excluded_result_types' => ['postal_code'],
                    // Must be a locality or admin area
                    'required_result_type_any' => ['locality', 'administrative_area_level_1', 'administrative_area_level_2', 'administrative_area_level_3', 'sublocality'],
                   
                    'context' => $context // Check Country and State only (No ZIP check for fallback)
                ]);

                if ($coords) {
                    $contact->update([
                        'latitude' => $coords['lat'],
                        'longitude' => $coords['lng'],
                        'geo_status' => 'success_city_fallback' // Indicate fallback used (optional, keeping status string simple usually better)
                    ]);
                     // Using standard 'success' status or maybe keeping 'success' is better for compatibility
                    $contact->update(['geo_status' => 'success']);
                    
                    Log::info("GeocodeTenantContactJob: Step 2 (City Fallback) Success for ID: {$contact->id}");
                    return;
                }
            }

            // If both failed
            $contact->update(['geo_status' => 'failed']);
            Log::warning("GeocodeTenantContactJob: Geocoding failed for ID: {$contact->id}");

        } catch (\Exception $e) {
            Log::error("GeocodeTenantContactJob: Failed for contact ID: {$this->contactId}. Error: " . $e->getMessage());
            if (isset($contact)) {
                $contact->update(['geo_status' => 'failed']);
            }
        } finally {
            // Reset to default connection
            $tenantService->resetToMasterDatabase();
        }
    }
}
