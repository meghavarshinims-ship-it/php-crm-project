<?php

namespace App\Observers;

use App\Models\Tenant\Opportunity;
use App\Models\Tenant\SystemCount;

class OpportunityObserver
{
    /**
     * Handle the Opportunity "created" event.
     */
    public function created(Opportunity $opportunity): void
    {
        SystemCount::incrementCount('opportunity');
    }

    /**
     * Handle the Opportunity "deleted" event.
     */
    public function deleted(Opportunity $opportunity): void
    {
        SystemCount::decrementCount('opportunity');
    }

    /**
     * Handle the Opportunity "restored" event.
     */
    public function restored(Opportunity $opportunity): void
    {
        SystemCount::incrementCount('opportunity');
    }

    /**
     * Handle the Opportunity "force deleted" event.
     */
    public function forceDeleted(Opportunity $opportunity): void
    {
        if (!$opportunity->deleted_at) {
            SystemCount::decrementCount('opportunity');
        }
    }
}
