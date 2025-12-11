<?php
namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;

class GenericFormProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        // Handle various field name variations
        $contactInfo = [
            'first_name' => $leadData['first_name'] ?? $leadData['firstName'] ?? $leadData['fname'] ?? $leadData['firstname'] ?? null,
            'last_name' => $leadData['last_name'] ?? $leadData['lastName'] ?? $leadData['lname'] ?? $leadData['lastname'] ?? null,
            'email' => $leadData['email'] ?? $leadData['Email'] ?? $leadData['e_mail'] ?? $leadData['email_address'] ?? null,
            'phone' => $this->formatPhone($leadData['phone'] ?? $leadData['Phone'] ?? $leadData['phone_number'] ?? $leadData['telephone'] ?? null),
            'company' => $leadData['company'] ?? $leadData['Company'] ?? $leadData['company_name'] ?? null,
            'job_title' => $leadData['job_title'] ?? $leadData['JobTitle'] ?? $leadData['job'] ?? $leadData['position'] ?? null,
            'source' => $leadData['source'] ?? $leadData['utm_source'] ?? 'website_form',
            'country' => $leadData['country'] ?? null,
            'city' => $leadData['city'] ?? null,
            'state' => $leadData['state'] ?? null,
            'zip_code' => $leadData['zip_code'] ?? $leadData['zip'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in form data");
        }

        return $this->createOrUpdateContact($contactInfo);
    }
}