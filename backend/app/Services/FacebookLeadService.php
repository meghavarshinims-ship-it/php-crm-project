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

class FacebookLeadService implements LeadServiceInterface
{
    private $employeeId;
    private $accessToken;
    private $pageId;
    private $tokenService;

    public function __construct($employeeId = null, $pageId = null)
    {
        $this->tokenService = new TokenService();
        
        if ($employeeId) {
            $this->employeeId = $employeeId;
        } else {
            $this->employeeId = $this->findEmployeeWithFacebookIntegration();
        }

        if (!$this->employeeId) {
            throw new \Exception('No employee with Facebook integration found');
        }

        $this->pageId = $pageId;
        $this->accessToken = $this->getAccessToken();
    }

    public function setPageId($pageId)
    {
        $this->pageId = $pageId;
        return $this;
    }

    public function setEmployeeId($employeeId)
    {
        $this->employeeId = $employeeId;
        return $this;
    }

    public function fetchLeads()
    {
        $leads = [];
        
        try {
            Log::info('Starting Facebook lead fetch', [
                'employee_id' => $this->employeeId,
                'page_id' => $this->pageId
            ]);

            // Get integration to access lead forms
            $integration = Integration::on('tenant')
                ->where('provider', 'facebook')
                ->where('master_id', $this->employeeId)
                ->first();

            if (!$integration) {
                throw new \Exception('Facebook integration not found');
            }

            $config = json_decode($integration->value, true);
            $leadForms = $config['lead_forms'] ?? [];

            foreach ($leadForms as $form) {
                $formLeads = $this->fetchLeadsFromForm($form['id']);
                $leads = array_merge($leads, $formLeads);
            }

            $this->updateLastSync();

            Log::info('Facebook leads processed successfully', [
                'employee_id' => $this->employeeId,
                'leads_count' => count($leads),
                'forms_processed' => count($leadForms)
            ]);

        } catch (\Exception $e) {
            Log::error('Facebook lead fetch error', [
                'employee_id' => $this->employeeId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }

        return $leads;
    }

    /**
     * Fetch leads from a specific Facebook form - NOW PUBLIC
     */
    public function fetchLeadsFromForm($formId)
    {
        $leads = [];
        
        try {
            $response = Http::get("https://graph.facebook.com/v19.0/{$formId}/leads", [
                'access_token' => $this->accessToken,
                'fields' => 'id,created_time,field_data',
            ]);

            if (!$response->successful()) {
                Log::error('Failed to fetch leads from Facebook form', [
                    'form_id' => $formId,
                    'response' => $response->json()
                ]);
                return $leads;
            }

            $leadsData = $response->json();
            $leadCount = count($leadsData['data'] ?? []);
            
            Log::info("Found {$leadCount} leads from Facebook form", [
                'form_id' => $formId,
                'employee_id' => $this->employeeId
            ]);

            foreach ($leadsData['data'] ?? [] as $leadData) {
                $contact = $this->processFacebookLead($leadData, $formId);
                if ($contact) {
                    $leads[] = $contact;
                }
            }

        } catch (\Exception $e) {
            Log::error('Error fetching leads from Facebook form', [
                'form_id' => $formId,
                'error' => $e->getMessage()
            ]);
        }

        return $leads;
    }

    /**
     * Process individual Facebook lead - NOW PUBLIC for webhook usage
     */
    public function processFacebookLead($leadData, $formId = null)
    {
        try {
            // Extract lead fields
            $fieldData = $leadData['field_data'] ?? [];
            $leadFields = [];

            foreach ($fieldData as $field) {
                $leadFields[$field['name']] = $field['values'][0] ?? null;
            }

            $leadInfo = [
                'name' => $leadFields['full_name'] ?? $leadFields['first_name'] ?? 'Facebook Lead',
                'email' => $leadFields['email'] ?? null,
                'phone' => $leadFields['phone_number'] ?? $leadFields['phone'] ?? null,
                'company' => $leadFields['company'] ?? null,
                'job_title' => $leadFields['job_title'] ?? null,
                'source' => 'facebook_lead',
                'source_id' => $leadData['id'] ?? null,
                'form_id' => $formId,
                'agent_id' => $this->employeeId,
                'raw_data' => [
                    'created_time' => $leadData['created_time'] ?? '',
                    'field_data' => $leadFields,
                    'lead_id' => $leadData['id'] ?? null
                ]
            ];

            return $this->createOrUpdateContact($leadInfo);

        } catch (\Exception $e) {
            Log::error('Error processing Facebook lead', [
                'lead_id' => $leadData['id'] ?? 'unknown',
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Create or update contact from Facebook lead data
     */
    private function createOrUpdateContact(array $leadData)
    {
        try {
            // Find existing contact by email or create new one
            $contact = Contact::where('email', $leadData['email'])->first();

            $contactData = $this->prepareContactData($leadData);

            if ($contact) {
                // Update existing contact but preserve some fields
                $preservedFields = ['created_at', 'id', 'agent_assign_date'];
                foreach ($preservedFields as $field) {
                    if (isset($contact->$field)) {
                        $contactData[$field] = $contact->$field;
                    }
                }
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
                // Create new contact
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

            Log::info("Contact {$action} from Facebook lead", [
                'contact_id' => $contact->id,
                'email' => $leadData['email'],
                'source' => $leadData['source'],
                'employee_id' => $this->employeeId
            ]);

            return $contact;

        } catch (\Exception $e) {
            Log::error('Failed to create/update contact from Facebook lead', [
                'email' => $leadData['email'] ?? 'unknown',
                'error' => $e->getMessage(),
                'lead_data' => $leadData
            ]);
            return null;
        }
    }

    /**
     * Prepare contact data for creation/update
     */
    private function prepareContactData(array $leadData)
    {
        // Get or create lead source
        $sourceId = $this->getOrCreateLeadSource($leadData['source']);
        $tagId = $this->getOrCreateTag("Facebook Lead");

        return [
            'first_name' => $this->extractFirstName($leadData['name']),
            'last_name' => $this->extractLastName($leadData['name']),
            'email' => $leadData['email'],
            'phone' => $leadData['phone'],
            'company' => $leadData['company'],
            'job_title' => $leadData['job_title'],
            'source_id' => $sourceId,
            'source' => $leadData['source'],
            'tag_id' => $tagId,
            'agent_id' => $leadData['agent_id'],
            'facebook_id' => $leadData['source_id'],
            'last_contacted_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ];
    }

    /**
     * Extract first name from full name
     */
    private function extractFirstName($fullName)
    {
        $nameParts = explode(' ', $fullName);
        return $nameParts[0] ?? $fullName;
    }

    /**
     * Extract last name from full name
     */
    private function extractLastName($fullName)
    {
        $nameParts = explode(' ', $fullName);
        if (count($nameParts) > 1) {
            array_shift($nameParts); // Remove first name
            return implode(' ', $nameParts);
        }
        return '';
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
                'description' => 'Automatically created from Facebook integration',
                'is_active' => true
            ]);
            
            Log::info('Created new lead source', ['source_id' => $source->id, 'name' => $sourceName]);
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
     * Find employee with Facebook integration
     */
    private function findEmployeeWithFacebookIntegration()
    {
        $facebookIntegrations = Integration::where('provider', 'facebook')
            ->where('key', 'config')
            ->get();

        foreach ($facebookIntegrations as $integration) {
            $employeeId = $integration->master_id;
            $employee = Employee::find($employeeId);
            if ($employee) {
                Log::info('Found employee with Facebook integration', [
                    'employee_id' => $employeeId,
                    'employee_name' => $employee->first_name . ' ' . $employee->last_name
                ]);
                return $employeeId;
            }
        }

        Log::warning('No employees found with Facebook integration');
        return null;
    }

    /**
     * Get Facebook access token
     */
    private function getAccessToken()
    {
        $integration = Integration::on('tenant')
            ->where('provider', 'facebook')
            ->where('master_id', $this->employeeId)
            ->first();

        if (!$integration) {
            throw new \Exception('Facebook integration not found');
        }

        $config = json_decode($integration->value, true);
        $accessToken = $this->getPageAccessToken($config, $this->pageId);

        if (!$accessToken) {
            Log::error('Failed to get valid Facebook access token', [
                'employee_id' => $this->employeeId,
                'page_id' => $this->pageId
            ]);
            throw new \Exception('Failed to get valid Facebook access token. Please check your Facebook integration.');
        }

        Log::info('Using valid Facebook access token', [
            'employee_id' => $this->employeeId,
            'page_id' => $this->pageId
        ]);
        
        return $accessToken;
    }

    /**
     * Get page access token from integration config
     */
    private function getPageAccessToken($config, $pageId = null)
    {
        $pages = $config['pages'] ?? [];
        
        if ($pageId) {
            foreach ($pages as $page) {
                if ($page['id'] === $pageId) {
                    return $page['access_token'];
                }
            }
        }
        
        // Return first page's token if no specific page requested
        return $pages[0]['access_token'] ?? $config['access_token'] ?? null;
    }

    /**
     * Update last sync time
     */
    private function updateLastSync()
    {
        Integration::updateOrCreate(
            [
                'provider' => 'facebook',
                'key' => 'last_sync_at',
                'master_id' => $this->employeeId,
            ],
            ['value' => now()->toDateTimeString()]
        );

        Log::debug('Updated last sync time for Facebook', ['employee_id' => $this->employeeId]);
    }

    /**
     * Process individual lead data (interface method)
     */
    public function processLead(array $leadData)
    {
        return $this->createOrUpdateContact($leadData);
    }

    /**
     * Create audit log for contact changes
     */
    protected function createAuditLog($auditable, $event, $oldValues = [], $newValues = [])
    {
        try {
            // Get employee details for audit
            $employee = Employee::find($this->employeeId);
            
            $auditData = [
                'auditable_type' => get_class($auditable),
                'auditable_id' => $auditable->id,
                'event' => $event,
                'user_type' => 'App\Models\Tenant\Employee',
                'user_id' => $this->employeeId,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'url' => 'cron-job',
                'ip_address' => '127.0.0.1',
                'user_agent' => 'Lead Fetch From Facebook',
                'tags' => 'facebook-lead-import',
                'created_at' => now(),
                'updated_at' => now(),
            ];

            // Create audit record
            Audit::create($auditData);

            Log::debug('Audit log created for contact', [
                'contact_id' => $auditable->id,
                'event' => $event,
                'employee_id' => $this->employeeId
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to create audit log', [
                'error' => $e->getMessage(),
                'contact_id' => $auditable->id ?? 'unknown'
            ]);
        }
    }

    /**
     * Get available lead forms for a page
     */
    public function getLeadForms($pageId = null)
    {
        try {
            $pageId = $pageId ?: $this->pageId;
            
            if (!$pageId) {
                throw new \Exception('Page ID is required');
            }

            $response = Http::get("https://graph.facebook.com/v19.0/{$pageId}/leadgen_forms", [
                'access_token' => $this->accessToken,
                'fields' => 'id,name,status,leads_count,created_time'
            ]);

            $formsData = $response->json();

            if (isset($formsData['error'])) {
                throw new \Exception($formsData['error']['message'] ?? 'Failed to fetch lead forms');
            }

            return $formsData['data'] ?? [];

        } catch (\Exception $e) {
            Log::error('Error fetching Facebook lead forms', [
                'page_id' => $pageId,
                'error' => $e->getMessage()
            ]);
            return [];
        }
    }
}
