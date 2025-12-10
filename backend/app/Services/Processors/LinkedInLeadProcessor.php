<?php
namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;
class LinkedInLeadProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        $contactInfo = [
            'first_name' => $leadData['firstName'] ?? null,
            'last_name' => $leadData['lastName'] ?? null,
            'email' => $leadData['email'] ?? null,
            'phone' => $this->formatPhone($leadData['phoneNumber'] ?? null),
            'company' => $leadData['companyName'] ?? null,
            'job_title' => $leadData['title'] ?? null,
            'source' => 'linkedin',
            'linkedin_lead_id' => $leadData['id'] ?? null,
            'linkedin_campaign_id' => $leadData['campaignId'] ?? null,
            'linkedin_form_id' => $leadData['leadFormId'] ?? null,
            'linkedin_member_id' => $leadData['memberId'] ?? null,
            'country' => $leadData['country'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in LinkedIn lead data");
        }

        return $this->createOrUpdateContact($contactInfo);
    }
}