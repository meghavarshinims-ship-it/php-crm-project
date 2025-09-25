<?php

namespace App\Observers;

use App\Models\Tenant\Lot;

class LotObserver
{
    /**
     * Handle the Lot "created" event.
     */
    public function created(Lot $lot): void
    {
        if ($lot->community) {
            $lot->community->updateAvailableSpecs();
        }
    }

    /**
     * Handle the Lot "updated" event.
     */
    public function updated(Lot $lot): void
    {
        // Check if community was changed
        if ($lot->isDirty('community_id')) {
            $originalCommunityId = $lot->getOriginal('community_id');
            $newCommunityId = $lot->community_id;

            // Update old community
            if ($originalCommunityId) {
                $originalCommunity = \App\Models\Tenant\Community::find($originalCommunityId);
                if ($originalCommunity) {
                    $originalCommunity->updateAvailableSpecs();
                }
            }

            // Update new community
            if ($newCommunityId && $lot->community) {
                $lot->community->updateAvailableSpecs();
            }
        } else {
            // Just update current community
            if ($lot->community) {
                $lot->community->updateAvailableSpecs();
            }
        }
    }

    /**
     * Handle the Lot "deleted" event.
     */
    public function deleted(Lot $lot): void
    {
        if ($lot->community) {
            $lot->community->updateAvailableSpecs();
        }
    }

    /**
     * Handle the Lot "restored" event.
     */
    public function restored(Lot $lot): void
    {
        if ($lot->community) {
            $lot->community->updateAvailableSpecs();
        }
    }

    /**
     * Handle the Lot "force deleted" event.
     */
    public function forceDeleted(Lot $lot): void
    {
        if ($lot->community) {
            $lot->community->updateAvailableSpecs();
        }
    }
}