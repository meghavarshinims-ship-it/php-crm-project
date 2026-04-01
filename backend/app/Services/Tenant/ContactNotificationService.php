<?php

namespace App\Services\Tenant;

use App\Models\Tenant\Contact;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class ContactNotificationService
{
    /**
     * Resolves a dynamic field from either the contact's standard columns
     * or the JSON custom_fields column. Returns a Carbon date instance or null.
     *
     * @param Contact $contact
     * @param string $columnName
     * @return Carbon|null
     */
    public function resolveDynamicFieldDate(Contact $contact, $columnName): ?Carbon
    {
        try {
            $value = null;

            // 1. Check if column exists directly on the model attributes natively
            if (array_key_exists($columnName, $contact->getAttributes())) {
                $value = $contact->{$columnName};
            } 
            // 2. Fall back to custom fields JSON
            else {
                $customFields = $contact->custom_fields;
                
                // Decode if it's a string (though Eloquent JSON cast may have already done this)
                if (is_string($customFields)) {
                    $customFields = json_decode($customFields, true);
                }

                if (is_array($customFields) && array_key_exists($columnName, $customFields)) {
                    $value = $customFields[$columnName];
                }
            }

            if (empty($value)) {
                return null;
            }

            // Attempt to parse as a valid Carbon Date
            return Carbon::parse($value);

        } catch (\Exception $e) {
            Log::warning("ContactNotificationService lookup failed for field {$columnName} on Contact {$contact->id}: " . $e->getMessage());
            return null;
        }
    }
}
