<?php

namespace App\Services;

use App\Interfaces\LeadServiceInterface;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Models\Tenant\Employee;
use App\Models\Tenant\LeadSource;
use App\Models\Tenant\Tag;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use OwenIt\Auditing\Models\Audit;
use Google\Client as GoogleClient;
use Google\Service\Sheets as GoogleSheets;

class GoogleAdsLeadService implements LeadServiceInterface
{
    private $employeeId;
    private $accessToken;
    private $refreshToken;
    private $developerToken;
    private $customerId;

    public function __construct($employeeId = null)
    {
        if ($employeeId) {
            $this->employeeId = $employeeId;
        } else {
            $this->employeeId = $this->findEmployeeWithGoogleAdsIntegration();
        }

        if (!$this->employeeId) {
            throw new \Exception('No employee with Google Ads integration found');
        }

        $this->loadGoogleAdsCredentials();
    }

    /**
     * Fetch leads directly from Google Ads Lead Forms API
     */
    public function fetchLeads()
    {
        $leads = [];
        
        try {
            Log::info('Starting Google Ads Lead API fetch', ['employee_id' => $this->employeeId]);

            // Method 1: Using Google Ads API for Lead Form Submissions
            $leads = $this->fetchLeadsFromAdsApi();

            // // Method 2: If Ads API fails, try Sheets API (common integration)
            // if (empty($leads)) {
            //     $leads = $this->fetchLeadsFromSheets();
            // }

            // // Method 3: Try Webhooks simulation (if configured)
            // if (empty($leads)) {
            //     $leads = $this->checkWebhookLeads();
            // }

            Log::info('Google Ads leads processed successfully', [
                'employee_id' => $this->employeeId,
                'leads_count' => count($leads)
            ]);

        } catch (\Exception $e) {
            Log::error('Google Ads lead fetch error', [
                'employee_id' => $this->employeeId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }

        return $leads;
    }

    /**
     * Fetch leads using Google Ads API
     */
    private function fetchLeadsFromAdsApi()
    {
        $leads = [];
        
        try {
            // Google Ads API endpoint for lead form submissions
            $url = "https://googleads.googleapis.com/v16/customers/{$this->customerId}/googleAds:searchStream";

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->accessToken,
                'Developer-Token' => $this->developerToken,
                'Content-Type' => 'application/json',
            ])->post($url, [
                'query' => "
                    SELECT
                        lead_form_submission_data.lead_form_submission_fields,
                        lead_form_submission_data.ad_group,
                        lead_form_submission_data.campaign,
                        lead_form_submission_data.submission_date_time,
                        lead_form_submission_data.gclid
                    FROM lead_form_submission_data
                    WHERE lead_form_submission_data.submission_date_time DURING LAST_7_DAYS
                "
            ]);

            if ($response->successful()) {
                $data = $response->json();
                
                foreach ($data['results'] ?? [] as $result) {
                    $leadData = $this->parseAdsApiLead($result);
                    if ($leadData) {
                        $contact = $this->createOrUpdateContact($leadData);
                        if ($contact) {
                            $leads[] = $contact;
                        }
                    }
                }

                Log::info('Fetched leads from Google Ads API', ['count' => count($leads)]);
            } else {
                Log::warning('Google Ads API request failed', [
                    'status' => $response->status(),
                    'response' => $response->body()
                ]);
            }

        } catch (\Exception $e) {
            Log::error('Error fetching from Google Ads API', ['error' => $e->getMessage()]);
        }

        return $leads;
    }

    /**
     * Parse Google Ads API lead response
     */
    private function parseAdsApiLead($apiData)
    {
        $leadFields = [];
        
        // Extract form submission fields
        foreach ($apiData['leadFormSubmissionData']['leadFormSubmissionFields'] ?? [] as $field) {
            $fieldName = $field['fieldName'] ?? '';
            $fieldValue = $field['fieldValue'] ?? '';
            
            if ($fieldName && $fieldValue) {
                $leadFields[strtolower($fieldName)] = $fieldValue;
            }
        }

        // Map common Google Ads lead form fields
        return [
            'name' => $leadFields['full_name'] ?? $leadFields['name'] ?? null,
            'email' => $leadFields['email'] ?? $leadFields['email_address'] ?? null,
            'phone' => $leadFields['phone'] ?? $leadFields['phone_number'] ?? $leadFields['telephone'] ?? null,
            'company' => $leadFields['company'] ?? $leadFields['company_name'] ?? $leadFields['business_name'] ?? null,
            'message' => $leadFields['message'] ?? $leadFields['comments'] ?? $leadFields['additional_information'] ?? null,
            'campaign' => $apiData['leadFormSubmissionData']['campaign'] ?? null,
            'ad_group' => $apiData['leadFormSubmissionData']['adGroup'] ?? null,
            'gclid' => $apiData['leadFormSubmissionData']['gclid'] ?? null,
            'submission_date' => $apiData['leadFormSubmissionData']['submissionDateTime'] ?? null,
            'source' => 'google_ads_api',
            'agent_id' => $this->employeeId,
            'raw_data' => $apiData
        ];
    }

    /**
     * Fetch leads from Google Sheets (common Google Ads lead destination)
     */
    private function fetchLeadsFromSheets()
    {
        $leads = [];
        
        try {
            $spreadsheetId = $this->getGoogleSheetsId();
            if (!$spreadsheetId) {
                return $leads;
            }

            $client = new GoogleClient();
            $client->setAccessToken($this->accessToken);
            
            $service = new GoogleSheets($client);
            $range = 'A:Z'; // Read all columns
            
            $response = $service->spreadsheets_values->get($spreadsheetId, $range);
            $values = $response->getValues();

            if (empty($values)) {
                return $leads;
            }

            // Assuming first row is headers
            $headers = array_shift($values);
            
            foreach ($values as $row) {
                $leadData = $this->parseSheetRow($headers, $row);
                if ($leadData && !empty($leadData['email'])) {
                    $contact = $this->createOrUpdateContact($leadData);
                    if ($contact) {
                        $leads[] = $contact;
                    }
                }
            }

            Log::info('Fetched leads from Google Sheets', ['count' => count($leads)]);

        } catch (\Exception $e) {
            Log::error('Error fetching from Google Sheets', ['error' => $e->getMessage()]);
        }

        return $leads;
    }

    /**
     * Parse Google Sheets row data
     */
    private function parseSheetRow($headers, $row)
    {
        $data = [];
        
        foreach ($headers as $index => $header) {
            if (isset($row[$index])) {
                $data[strtolower(trim($header))] = trim($row[$index]);
            }
        }

        // Map common column names
        return [
            'name' => $data['name'] ?? $data['full name'] ?? $data['contact name'] ?? null,
            'email' => $data['email'] ?? $data['email address'] ?? null,
            'phone' => $data['phone'] ?? $data['phone number'] ?? $data['telephone'] ?? null,
            'company' => $data['company'] ?? $data['company name'] ?? $data['business'] ?? null,
            'message' => $data['message'] ?? $data['comments'] ?? $data['inquiry'] ?? null,
            'campaign' => $data['campaign'] ?? $data['ad campaign'] ?? null,
            'source' => 'google_ads_sheets',
            'agent_id' => $this->employeeId,
            'submission_date' => $data['timestamp'] ?? $data['submission date'] ?? now()->toDateTimeString(),
            'raw_data' => $data
        ];
    }

    /**
     * Check for webhook-delivered leads (if you have webhook setup)
     */
    private function checkWebhookLeads()
    {
        $leads = [];
        
        try {
            // Check database for webhook-received leads that haven't been processed
            $webhookLeads = \App\Models\Tenant\GoogleAdsWebhookLead::where('processed', false)->get();
            
            foreach ($webhookLeads as $webhookLead) {
                $leadData = json_decode($webhookLead->lead_data, true);
                $contact = $this->createOrUpdateContact($leadData);
                
                if ($contact) {
                    $webhookLead->update(['processed' => true]);
                    $leads[] = $contact;
                }
            }

            Log::info('Processed webhook leads', ['count' => count($leads)]);

        } catch (\Exception $e) {
            Log::error('Error processing webhook leads', ['error' => $e->getMessage()]);
        }

        return $leads;
    }

    /**
     * Load Google Ads API credentials from integration
     */
    private function loadGoogleAdsCredentials()
    {
        // $integration = Integration::where('provider', Integration::PROVIDER_GMAIL)
        //     ->where('master_id', $this->employeeId)
        //     ->first();
        $integration = Integration::on('tenant')
        ->where('provider', Integration::PROVIDER_GMAIL)
        ->where('key', 'access_token')
        ->where('master_id', $this->employeeId)
        ->first();
        if (!$integration) {
            throw new \Exception('Google Ads integration not found for employee');
        }

        $config = json_decode($integration->value, true);
        
        $this->accessToken = $config['access_token'] ?? null;
        $this->refreshToken = $config['refresh_token'] ?? null;
        $this->developerToken = $config['developer_token'] ?? null;
        $this->customerId = $config['customer_id'] ?? null;

        if (!$this->accessToken || !$this->developerToken || !$this->customerId) {
            throw new \Exception('Missing required Google Ads credentials');
        }

        // Refresh token if needed
        if ($this->isTokenExpired()) {
            $this->refreshAccessToken();
        }
    }

    /**
     * Get Google Sheets ID from integration
     */
    private function getGoogleSheetsId()
    {
        $integration = Integration::where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', 'spreadsheet_id')
            ->where('master_id', $this->employeeId)
            ->first();

        return $integration ? $integration->value : null;
    }

    /**
     * Check if access token is expired
     */
    private function isTokenExpired()
    {
        $integration = Integration::where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', 'token_expires_at')
            ->where('master_id', $this->employeeId)
            ->first();

        if (!$integration) {
            return true;
        }

        return now()->greaterThan($integration->value);
    }

    /**
     * Refresh Google Ads access token
     */
    private function refreshAccessToken()
    {
        try {
            $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'client_id' => config('services.google_ads.client_id'),
                'client_secret' => config('services.google_ads.client_secret'),
                'refresh_token' => $this->refreshToken,
                'grant_type' => 'refresh_token',
            ]);

            if ($response->successful()) {
                $data = $response->json();
                $this->accessToken = $data['access_token'];
                
                // Update integration with new token
                $integration = Integration::where('provider', Integration::PROVIDER_GMAIL)
                    ->where('master_id', $this->employeeId)
                    ->first();

                if ($integration) {
                    $config = json_decode($integration->value, true);
                    $config['access_token'] = $this->accessToken;
                    $integration->update(['value' => json_encode($config)]);
                }

                // Update expiry
                Integration::updateOrCreate(
                    [
                        'provider' => Integration::PROVIDER_GMAIL,
                        'key' => 'token_expires_at',
                        'master_id' => $this->employeeId,
                    ],
                    ['value' => now()->addSeconds($data['expires_in'] ?? 3600)]
                );

                Log::info('Google Ads access token refreshed');
            } else {
                throw new \Exception('Failed to refresh token: ' . $response->body());
            }

        } catch (\Exception $e) {
            Log::error('Error refreshing Google Ads token', ['error' => $e->getMessage()]);
            throw $e;
        }
    }

    /**
     * Create or update contact from lead data
     */
    private function createOrUpdateContact(array $leadData)
    {
        try {
            $contact = Contact::where('email', $leadData['email'])->first();
            $contactData = $this->prepareContactData($leadData);

            if ($contact) {
                $oldData = $contact->toArray();
                $contact->update($contactData);
                try {
                    app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Updated', 'Contact', $contact->id);
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Contact Updated Email Trigger failed: ' . $e->getMessage());
                }
                $contact->tags()->sync($contactData['tag_id']);
                $action = 'updated';
                $this->createAuditLog($contact, 'updated', $oldData, $contact->toArray());
            } else {
                $contact = Contact::create($contactData);
                try {
                    app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Created', 'Contact', $contact->id);
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Contact Created Email Trigger failed: ' . $e->getMessage());
                }
                $contact->tags()->sync($contactData['tag_id']);
                $action = 'created';
                $this->createAuditLog($contact, 'created', [], $contact->toArray());
            }

            Log::info("Contact {$action} from Google Ads lead", [
                'contact_id' => $contact->id,
                'email' => $leadData['email'],
                'campaign' => $leadData['campaign'] ?? 'Unknown',
                'employee_id' => $this->employeeId
            ]);

            return $contact;

        } catch (\Exception $e) {
            Log::error('Failed to create/update contact from Google Ads lead', [
                'email' => $leadData['email'] ?? 'unknown',
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Prepare contact data for storage
     */
    private function prepareContactData(array $leadData)
    {
        $sourceId = $this->getOrCreateLeadSource('Google Ads');
        $tagId = $this->getOrCreateTag("Google Ads Lead");

        // Prepare notes with campaign information
        $notes = "Google Ads Lead Submission\n";
        $notes .= "Source: " . ($leadData['source'] ?? 'Google Ads API') . "\n";
        if (!empty($leadData['campaign'])) $notes .= "Campaign: " . $leadData['campaign'] . "\n";
        if (!empty($leadData['ad_group'])) $notes .= "Ad Group: " . $leadData['ad_group'] . "\n";
        if (!empty($leadData['gclid'])) $notes .= "GCLID: " . $leadData['gclid'] . "\n";
        if (!empty($leadData['message'])) $notes .= "Message: " . $leadData['message'];

        $nameParts = $this->splitName($leadData['name'] ?? '');

        return [
            'first_name' => $nameParts['first_name'],
            'last_name' => $nameParts['last_name'],
            'email' => $leadData['email'],
            'phone' => $leadData['phone'],
            'company' => $leadData['company'] ?? null,
            'source_id' => $sourceId,
            'source' => 'google_ads',
            'tag_id' => $tagId,
            'agent_id' => $leadData['agent_id'],
            'message' => $notes,
            'last_contacted_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ];
    }

    /**
     * Split full name into first and last name
     */
    private function splitName($fullName)
    {
        if (empty($fullName)) {
            return ['first_name' => null, 'last_name' => null];
        }

        $parts = explode(' ', trim($fullName));
        $firstName = array_shift($parts);
        $lastName = !empty($parts) ? implode(' ', $parts) : null;

        return [
            'first_name' => $firstName,
            'last_name' => $lastName
        ];
    }

    /**
     * Find employee with Google Ads integration
     */
    private function findEmployeeWithGoogleAdsIntegration()
    {
        $integrations = Integration::where('provider', Integration::PROVIDER_GMAIL)
            ->get();

        foreach ($integrations as $integration) {
            $employeeId = $integration->master_id;
            $employee = Employee::find($employeeId);
            if ($employee) {
                Log::info('Found employee with Google Ads integration', [
                    'employee_id' => $employeeId,
                    'employee_name' => $employee->first_name . ' ' . $employee->last_name
                ]);
                return $employeeId;
            }
        }

        Log::warning('No employees found with Google Ads integration');
        return null;
    }

    /**
     * Get or create lead source
     */
    private function getOrCreateLeadSource($sourceName)
    {
        $source = LeadSource::where('name', $sourceName)->first();

        if (!$source) {
            $source = LeadSource::create([
                'name' => $sourceName,
                'description' => 'Automatically created from Google Ads API integration',
                'is_active' => true
            ]);
        }

        return $source->id;
    }

    /**
     * Get or create tag
     */
    private function getOrCreateTag($tagName)
    {
        $tag = Tag::where('name', $tagName)->first();
        if (!$tag) {
            $tag = Tag::create([
                'name' => $tagName,
                'record_status' => 1
            ]);
        }
        return $tag->id;
    }

    /**
     * Create audit log
     */
    protected function createAuditLog($auditable, $event, $oldValues = [], $newValues = [])
    {
        try {
            $auditData = [
                'auditable_type' => get_class($auditable),
                'auditable_id' => $auditable->id,
                'event' => $event,
                'user_type' => 'App\Models\Tenant\Employee',
                'user_id' => $this->employeeId,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'url' => 'google-ads-api',
                'ip_address' => '127.0.0.1',
                'user_agent' => 'Google Ads Lead API',
                'tags' => 'google-ads-api-import',
                'created_at' => now(),
                'updated_at' => now(),
            ];

            Audit::create($auditData);

        } catch (\Exception $e) {
            Log::error('Failed to create audit log for Google Ads lead', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Process individual lead (interface method)
     */
    public function processLead(array $leadData)
    {
        return $this->createOrUpdateContact($leadData);
    }

    /**
     * Manual lead submission from webhook
     */
    public function submitWebhookLead(array $webhookData)
    {
        try {
            $leadData = $this->parseWebhookData($webhookData);
            return $this->createOrUpdateContact($leadData);
        } catch (\Exception $e) {
            Log::error('Error processing webhook lead', [
                'webhook_data' => $webhookData,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Parse webhook data from Google Ads
     */
    private function parseWebhookData($webhookData)
    {
        // Google Ads webhook structure
        return [
            'name' => $webhookData['full_name'] ?? $webhookData['name'] ?? null,
            'email' => $webhookData['email'] ?? null,
            'phone' => $webhookData['phone'] ?? $webhookData['phone_number'] ?? null,
            'company' => $webhookData['company'] ?? null,
            'message' => $webhookData['message'] ?? $webhookData['comments'] ?? null,
            'campaign' => $webhookData['campaign'] ?? null,
            'ad_group' => $webhookData['ad_group'] ?? null,
            'gclid' => $webhookData['gclid'] ?? null,
            'source' => 'google_ads_webhook',
            'agent_id' => $this->employeeId,
            'raw_data' => $webhookData
        ];
    }
}
