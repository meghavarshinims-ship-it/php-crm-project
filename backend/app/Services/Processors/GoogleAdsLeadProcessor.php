<?php

namespace App\Services\Processors;

use App\Models\Tenant\Contact;
use Illuminate\Support\Str;

class GoogleAdsLeadProcessor extends BaseLeadProcessor
{
    public function process(array $leadData): ?Contact
    {
        // Check if this is a test lead
        $isTest = $leadData['is_test'] ?? false;
        
        // Extract contact information from user_column_data
        $contactInfo = $this->extractContactInfo($leadData);
        
        if (empty($contactInfo['email'])) {
            throw new \Exception("No email found in Google Ads lead data");
        }

        // Add Google Ads specific metadata
        $contactInfo = array_merge($contactInfo, [
            'source' => 'google_ads',
            'google_ads_lead_id' => $leadData['lead_id'] ?? null,
            'google_ads_campaign_id' => $leadData['campaign_id'] ?? null,
            'google_ads_form_id' => $leadData['form_id'] ?? null,
            'google_ads_adgroup_id' => $leadData['adgroup_id'] ?? null,
            'google_ads_creative_id' => $leadData['creative_id'] ?? null,
            'gclid' => $leadData['gcl_id'] ?? null,
            'is_test_lead' => $isTest,
            'api_version' => $leadData['api_version'] ?? null,
        ]);

        $contact = $this->createOrUpdateContact($contactInfo);

        // Log test leads separately
        if ($isTest) {
            \Log::info("Google Ads test lead processed", [
                'lead_id' => $leadData['lead_id'],
                'contact_id' => $contact->id,
                'email' => $contactInfo['email']
            ]);
        }

        return $contact;
    }

    private function extractContactInfo(array $leadData): array
    {
        $contactInfo = [
            'first_name' => null,
            'last_name' => null,
            'email' => null,
            'phone' => null,
            'company' => null,
            'job_title' => null,
        ];

        // Extract from user_column_data array
        if (isset($leadData['user_column_data']) && is_array($leadData['user_column_data'])) {
            foreach ($leadData['user_column_data'] as $column) {
                $this->processColumn($column, $contactInfo);
            }
        }

        return $contactInfo;
    }

    private function processColumn(array $column, array &$contactInfo): void
    {
        $columnId = $column['column_id'] ?? null;
        $stringValue = $column['string_value'] ?? null;
        
        if (empty($stringValue)) {
            return;
        }

        switch ($columnId) {
            case 'FULL_NAME':
                $this->processFullName($stringValue, $contactInfo);
                break;
                
            case 'FIRST_NAME':
                $contactInfo['first_name'] = $stringValue;
                break;
                
            case 'LAST_NAME':
                $contactInfo['last_name'] = $stringValue;
                break;
                
            case 'EMAIL':
                $contactInfo['email'] = strtolower(trim($stringValue));
                break;
                
            case 'PHONE_NUMBER':
                $contactInfo['phone'] = $this->formatPhone($stringValue);
                break;
                
            case 'COMPANY_NAME':
                $contactInfo['company'] = $stringValue;
                break;
                
            case 'JOB_TITLE':
                $contactInfo['job_title'] = $stringValue;
                break;
                
            case 'COUNTRY':
            case 'CITY':
            case 'STATE':
            case 'ZIP_CODE':
                // Store additional fields if needed
                $contactInfo[strtolower($columnId)] = $stringValue;
                break;
                
            default:
                // Store custom fields
                $columnName = Str::slug($column['column_name'] ?? $columnId, '_');
                $contactInfo[$columnName] = $stringValue;
                break;
        }
    }

    private function processFullName(string $fullName, array &$contactInfo): void
    {
        $nameParts = explode(' ', trim($fullName), 2);
        
        if (count($nameParts) === 1) {
            $contactInfo['first_name'] = $nameParts[0];
        } else {
            $contactInfo['first_name'] = $nameParts[0];
            $contactInfo['last_name'] = $nameParts[1];
        }
    }

    private function formatPhone(string $phone): string
    {
        // Basic phone formatting - remove non-numeric characters except +
        $formatted = preg_replace('/[^\d+]/', '', $phone);
        
        // If it starts with 1 and has 11 digits, assume US number
        if (strlen($formatted) === 11 && str_starts_with($formatted, '1')) {
            $formatted = '+' . $formatted;
        }
        // If it's 10 digits and doesn't start with +, assume US number
        elseif (strlen($formatted) === 10 && !str_starts_with($formatted, '+')) {
            $formatted = '+1' . $formatted;
        }
        
        return $formatted;
    }
}