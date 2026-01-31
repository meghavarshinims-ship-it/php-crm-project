<?php

namespace App\Observers;


use App\Models\Tenant\Contact;
use App\Models\Tenant\SystemCount;
use App\Jobs\GeocodeTenantContactJob;
use App\Models\Company;
use Illuminate\Support\Facades\Log;

class ContactObserver
{
    /**
     * Handle the Contact "creating" event.
     */
    public function creating(Contact $contact): void
    {
        if (empty($contact->geo_status)) {
            $contact->geo_status = 'pending';
        }
    }

    /**
     * Handle the Contact "created" event.
     */
    public function created(Contact $contact): void
    {
        SystemCount::incrementCount('contact');

        $this->triggerGeocoding($contact);
    }

    /**
     * Handle the Contact "updating" event.
     */
    public function updating(Contact $contact): void
    {
        // If address related fields changed, reset geo_status to pending
        if ($contact->isDirty(['address', 'city_id', 'state_id', 'country_id', 'zip_code'])) {
            $contact->geo_status = 'pending';
        }
    }

    /**
     * Handle the Contact "updated" event.
     */
    public function updated(Contact $contact): void
    {
        // Check if geo_status is pending, which indicates address change
        if ($contact->geo_status === 'pending') {
            $this->triggerGeocoding($contact);
        }
    }

    /**
     * Trigger the geocoding job if valid.
     */
    protected function triggerGeocoding(Contact $contact): void
    {
        // Simple check: needs at least an address
        if (empty($contact->address)) {
            return;
        }

        $companyId = $this->getCompanyId();

        if ($companyId) {
            GeocodeTenantContactJob::dispatch($companyId, $contact->id)->afterCommit();
            Log::info("ContactObserver: Dispatched geocoding job for Contact ID: {$contact->id}");
        } else {
            Log::warning("ContactObserver: Could not determine Company ID for Contact ID: {$contact->id}. Geocoding skipped.");
        }
    }

    /**
     * Resolve the current Company ID from the request tenant context.
     */
    protected function getCompanyId(): ?int
    {
        $identifier = request()->attributes->get('requestIdentifier') ?? request()->header('x-tenant') ?? request()->query('tenantname');

        if (!$identifier) {
            return null;
        }

        // Company model uses 'mysql' connection by default, so we can query it directly
        return Company::where('identifier', $identifier)->value('id');
    }

    /**
     * Handle the Contact "deleted" event.
     */
    public function deleted(Contact $contact): void
    {
        SystemCount::decrementCount('contact');
    }

    /**
     * Handle the Contact "restored" event.
     */
    public function restored(Contact $contact): void
    {
        SystemCount::incrementCount('contact');
    }

    /**
     * Handle the Contact "force deleted" event.
     */
    public function forceDeleted(Contact $contact): void
    {
        // Only decrement if it wasn't already decremented via soft-delete
        if (!$contact->deleted_at) {
            SystemCount::decrementCount('contact');
        }
    }
}
