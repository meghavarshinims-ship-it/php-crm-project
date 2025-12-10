<?php
namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;
class InstagramLeadProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        $fieldData = $this->extractFieldData($leadData);
        
        $contactInfo = [
            'first_name' => $fieldData['first_name'] ?? null,
            'last_name' => $fieldData['last_name'] ?? null,
            'email' => $fieldData['email'] ?? null,
            'phone' => $this->formatPhone($fieldData['phone_number'] ?? null),
            'source' => 'instagram',
            'instagram_lead_id' => $leadData['entry'][0]['changes'][0]['value']['leadgen_id'] ?? null,
            'instagram_user_id' => $leadData['entry'][0]['changes'][0]['value']['instagram_user_id'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in Instagram lead data");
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