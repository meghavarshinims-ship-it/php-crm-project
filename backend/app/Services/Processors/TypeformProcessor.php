<?php
namespace App\Services\Processors;
use App\Models\Tenant\Contact;
use Illuminate\Support\Str;

class TypeformProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        $answers = $leadData['form_response']['answers'] ?? [];
        $hidden = $leadData['form_response']['hidden'] ?? [];
        
        $fields = $this->extractAnswers($answers);

        $contactInfo = [
            'first_name' => $fields['first_name'] ?? $fields['firstName'] ?? $hidden['first_name'] ?? null,
            'last_name' => $fields['last_name'] ?? $fields['lastName'] ?? $hidden['last_name'] ?? null,
            'email' => $fields['email'] ?? $hidden['email'] ?? null,
            'phone' => $this->formatPhone($fields['phone'] ?? $fields['phone_number'] ?? null),
            'company' => $fields['company'] ?? $fields['company_name'] ?? null,
            'job_title' => $fields['job_title'] ?? $fields['title'] ?? null,
            'source' => 'typeform',
            'typeform_form_id' => $leadData['form_response']['form_id'] ?? null,
            'typeform_response_id' => $leadData['form_response']['token'] ?? null,
        ];

        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in Typeform response");
        }

        return $this->createOrUpdateContact($contactInfo);
    }

    private function extractAnswers(array $answers): array
    {
        $fields = [];
        
        foreach ($answers as $answer) {
            $fieldRef = $answer['field']['ref'] ?? null;
            $value = $this->extractAnswerValue($answer);
            
            if ($fieldRef && $value) {
                $fields[$fieldRef] = $value;
            }
        }
        
        return $fields;
    }

    private function extractAnswerValue(array $answer)
    {
        return match($answer['type']) {
            'text', 'email' => $answer['text'] ?? null,
            'phone_number' => $answer['phone_number'] ?? null,
            'choice' => $answer['choice']['label'] ?? null,
            'choices' => implode(', ', $answer['choices']['labels'] ?? []),
            'date' => $answer['date'] ?? null,
            'number' => $answer['number'] ?? null,
            'boolean' => $answer['boolean'] ? 'Yes' : 'No',
            default => null
        };
    }
}