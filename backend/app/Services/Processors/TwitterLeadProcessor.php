<?php
namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;
class TwitterLeadProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        $contactInfo = [
            'first_name' => $leadData['first_name'] ?? null,
            'last_name' => $leadData['last_name'] ?? null,
            'email' => $leadData['email'] ?? null,
            'phone' => $this->formatPhone($leadData['phone_number'] ?? null),
            'source' => 'twitter',
            'twitter_lead_id' => $leadData['lead_id'] ?? null,
            'twitter_card_id' => $leadData['card_id'] ?? null,
            'twitter_user_id' => $leadData['user_id'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in Twitter lead data");
        }

        return $this->createOrUpdateContact($contactInfo);
    }
}