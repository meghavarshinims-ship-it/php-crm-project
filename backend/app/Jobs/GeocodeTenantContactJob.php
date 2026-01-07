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
                Log::error("GeocodeTenantContactJob: Contact not found. ID: {$this->contactId} in Company: {$company->identifier}");
                return;
            }

            // Build full address
            $addressParts = array_filter([
                $contact->address,
                $contact->city?->name ?? $contact->city_id,
                $contact->state?->name ?? $contact->state_id,
                $contact->zip_code,
                $contact->country?->name ?? $contact->country_id,
            ]);

            $fullAddress = implode(', ', $addressParts);

            if (empty($fullAddress)) {
                $contact->update(['geo_status' => 'failed']);
                return;
            }
            
            // Build Context for Validation
            $context = [];
            if ($contact->country) {
                $context['country_code'] = $contact->country->iso_code ?? $contact->country->code;
            }
            if ($contact->state) {
                $context['state_name'] = $contact->state->name;
            }
            if ($contact->zip_code) {
                $context['zip'] = $contact->zip_code;
            }

            $coords = $geocodeService->getLatLng($fullAddress, $context);

            if ($coords) {
                $contact->update([
                    'latitude' => $coords['lat'],
                    'longitude' => $coords['lng'],
                    'geo_status' => 'success'
                ]);
            } else {
                $contact->update(['geo_status' => 'failed']);
                Log::warning("GeocodeTenantContactJob: Validation failed for ID: {$contact->id}"); 
            }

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
