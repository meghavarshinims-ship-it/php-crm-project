<?php

namespace App\Services\Processors;

use App\Models\Tenant\Contact;

abstract class BaseLeadProcessor
{
    abstract public function process(array $leadData): ?Contact;

    protected function createOrUpdateContact(array $contactInfo): ?Contact
    {
        if (empty($contactInfo['email'])) {
            throw new \Exception("No email provided in lead data");
        }

        // Remove null values to prevent overwriting existing data with null
        $contactInfo = array_filter($contactInfo, function ($value) {
            return $value !== null;
        });

        return Contact::updateOrCreate(
            ['email' => $contactInfo['email']],
            array_merge($contactInfo, [
                'last_lead_received_at' => now(),
            ])
        );
    }

    protected function formatPhone(?string $phone): ?string
    {
        if (empty($phone)) {
            return null;
        }

        // Remove all non-numeric characters except +
        $cleaned = preg_replace('/[^\d+]/', '', $phone);
        
        if (empty($cleaned)) {
            return null;
        }

        // If it starts with +, return as is (international format)
        if (str_starts_with($cleaned, '+')) {
            return $cleaned;
        }

        // Handle US numbers
        if (strlen($cleaned) === 10) {
            return '+1' . $cleaned;
        }
        
        if (strlen($cleaned) === 11 && str_starts_with($cleaned, '1')) {
            return '+' . $cleaned;
        }

        // Return original if we can't format it properly
        return $phone;
    }
}