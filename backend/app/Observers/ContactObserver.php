<?php

namespace App\Observers;

use App\Models\Tenant\Contact;
use App\Models\Tenant\SystemCount;

class ContactObserver
{
    /**
     * Handle the Contact "created" event.
     */
    public function created(Contact $contact): void
    {
        SystemCount::incrementCount('contact');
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
