<?php
namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;

class HubSpotProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        $properties = $leadData['properties'] ?? $leadData;
        
        $contactInfo = [
            'first_name' => $properties['firstname'] ?? $properties['firstName'] ?? null,
            'last_name' => $properties['lastname'] ?? $properties['lastName'] ?? null,
            'email' => $properties['email'] ?? null,
            'phone' => $this->formatPhone($properties['phone'] ?? $properties['mobilephone'] ?? null),
            'company' => $properties['company'] ?? $properties['companyname'] ?? null,
            'job_title' => $properties['jobtitle'] ?? null,
            'source' => 'hubspot',
            'hubspot_contact_id' => $leadData['objectId'] ?? null,
            'hubspot_company_id' => $properties['associatedcompanyid'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in HubSpot contact data");
        }

        return $this->createOrUpdateContact($contactInfo);
    }
}