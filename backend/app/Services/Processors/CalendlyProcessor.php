<?php
namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;
class CalendlyProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        $payload = $leadData['payload'] ?? $leadData;
        
        $contactInfo = [
            'first_name' => $payload['first_name'] ?? $payload['firstName'] ?? null,
            'last_name' => $payload['last_name'] ?? $payload['lastName'] ?? null,
            'email' => $payload['email'] ?? null,
            'phone' => $this->formatPhone($payload['phone'] ?? $payload['telephone'] ?? null),
            'source' => 'calendly',
            'calendly_event_id' => $payload['event']['uuid'] ?? null,
            'calendly_invitee_id' => $payload['invitee']['uuid'] ?? null,
            'meeting_type' => $payload['event_type']['name'] ?? null,
            'meeting_time' => $payload['event']['start_time'] ?? null,
            'timezone' => $payload['event']['timezone'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in Calendly booking");
        }

        return $this->createOrUpdateContact($contactInfo);
    }
}