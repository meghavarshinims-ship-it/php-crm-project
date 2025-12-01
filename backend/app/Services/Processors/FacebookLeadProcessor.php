<?php

namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;
class FacebookLeadProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        // Extract lead data from Facebook webhook format
        $fieldData = $this->extractFieldData($leadData);
        
        $contactInfo = [
            'first_name' => $fieldData['first_name'] ?? null,
            'last_name' => $fieldData['last_name'] ?? null,
            'email' => $fieldData['email'] ?? null,
            'phone' => $this->formatPhone($fieldData['phone_number'] ?? null),
            'company' => $fieldData['company'] ?? null,
            'job_title' => $fieldData['job_title'] ?? null,
            'source' => 'facebook',
            'facebook_lead_id' => $leadData['entry'][0]['changes'][0]['value']['leadgen_id'] ?? null,
            'facebook_page_id' => $leadData['entry'][0]['changes'][0]['value']['page_id'] ?? null,
            'facebook_form_id' => $leadData['entry'][0]['changes'][0]['value']['form_id'] ?? null,
            'country' => $fieldData['country'] ?? null,
            'city' => $fieldData['city'] ?? null,
            'state' => $fieldData['state'] ?? null,
            'zip_code' => $fieldData['zip_code'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in Facebook lead data");
        }

        return $this->createOrUpdateContact($contactInfo);
    }

    private function extractFieldData(array $leadData): array
    {
        $fields = [];
        
        if (isset($leadData['entry'][0]['changes'][0]['value']['field_data'])) {
            foreach ($leadData['entry'][0]['changes'][0]['value']['field_data'] as $field) {
                $fieldName = $field['name'] ?? null;
                $fieldValue = $field['values'][0] ?? null;
                
                if ($fieldName && $fieldValue) {
                    $fields[$fieldName] = $fieldValue;
                }
            }
        }
        
        return $fields;
    }
}