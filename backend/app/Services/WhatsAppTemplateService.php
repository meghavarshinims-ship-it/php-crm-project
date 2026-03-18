<?php

namespace App\Services;

use App\Models\Tenant\WhatsAppTemplate;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\Integration;
use App\Models\Tenant\WhatsAppWabaAccount;

class WhatsAppTemplateService
{
    protected string $accessToken;
    protected string $businessAccountId;
    protected string $baseUrl = 'https://graph.facebook.com/v23.0';

    public function __construct()
    {
        // $this->accessToken = config('services.meta.token');
        // // $this->businessAccountId = config('services.meta.business_account_id');
        // $this->accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
        // //$this->businessAccountId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');

        // $selectedWaba = WhatsAppWabaAccount::getSelected();
        // $this->businessAccountId = $selectedWaba ? $selectedWaba->waba_id : Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
    }

    protected function init()
    {
        $this->accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token') ?? '';
        $selectedWaba = WhatsAppWabaAccount::getSelected();
        $this->businessAccountId = $selectedWaba ? $selectedWaba->waba_id : Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
    }

    /**
     * Create template in WhatsApp Cloud API
     */
    public function createTemplate(WhatsAppTemplate $template): array
    {
        $this->init();
        $url = "{$this->baseUrl}/{$this->businessAccountId}/message_templates";

        $payload = [
            'name' => $template->name,
            'language' => $template->language,
            'category' => $template->category,
            'components' => $template->components
        ];

        try {
            $response = Http::withToken($this->accessToken)
                ->post($url, $payload);

            if ($response->successful()) {
                $data = $response->json();

                // Update template with WhatsApp template ID
                $template->update([
                    'template_id' => $data['id'] ?? null,
                    'status' => WhatsAppTemplate::STATUS_PENDING
                ]);

                Log::info('WhatsApp template created successfully', [
                    'template_id' => $template->id,
                    'whatsapp_template_id' => $data['id'] ?? null,
                    'url' => $url,
                    'response' => $response
                ]);

                return [
                    'success' => true,
                    'data' => $data,
                    'message' => 'Template submitted for approval'
                ];
            }

            Log::error('Failed to create WhatsApp template', [
                'response' => $response->json(),
                'status' => $response->status()
            ]);

            return [
                'success' => false,
                'message' => 'Failed to create template',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            Log::error('Error creating WhatsApp template', [
                'error' => $e->getMessage(),
                'template_id' => $template->id
            ]);

            return [
                'success' => false,
                'message' => 'An error occurred while creating template',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Edit/Update template in WhatsApp Cloud API
     */
    public function editTemplate(string $templateId, array $templateData): array
    {
        $this->init();
        $url = "{$this->baseUrl}/{$templateId}";

        $payload = [
            'name' => $templateData['name'],
            'language' => $templateData['language'],
            'category' => $templateData['category'],
            'components' => $templateData['components']
        ];

        try {
            $response = Http::withToken($this->accessToken)
                ->post($url, $payload);

            if ($response->successful()) {
                $data = $response->json();

                Log::info('WhatsApp template updated successfully', [
                    'template_id' => $templateId,
                    'whatsapp_response' => $data
                ]);

                return [
                    'success' => true,
                    'data' => $data,
                    'message' => 'Template updated and resubmitted for approval'
                ];
            }

            Log::error('Failed to update WhatsApp template', [
                'template_id' => $templateId,
                'response' => $response->json(),
                'status' => $response->status()
            ]);

            return [
                'success' => false,
                'message' => 'Failed to update template on Facebook',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            Log::error('Error updating WhatsApp template', [
                'error' => $e->getMessage(),
                'template_id' => $templateId
            ]);

            return [
                'success' => false,
                'message' => 'An error occurred while updating template on Facebook',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get template status from WhatsApp Cloud API
     */
    public function getTemplateStatus(string $templateId): array
    {
        $this->init();
        $url = "{$this->baseUrl}/{$templateId}";

        try {
            $response = Http::withToken($this->accessToken)->get($url);

            if ($response->successful()) {
                return [
                    'success' => true,
                    'data' => $response->json()
                ];
            }

            return [
                'success' => false,
                'message' => 'Failed to get template status',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'message' => 'Error getting template status',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Delete template from WhatsApp Cloud API
     */
    public function deleteTemplate(string $templateId, string $templateName): array
    {
        $this->init();
        $url = "{$this->baseUrl}/{$this->businessAccountId}/message_templates";

        try {
            $response = Http::withToken($this->accessToken)
                ->delete($url, [
                    'name' => $templateName
                ]);

            if ($response->successful()) {
                return [
                    'success' => true,
                    'message' => 'Template deleted successfully'
                ];
            }

            return [
                'success' => false,
                'message' => 'Failed to delete template',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'message' => 'Error deleting template',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get all templates from WhatsApp Cloud API
     */
    public function getAllTemplates(): array
    {
        $this->init();
        $url = "{$this->baseUrl}/{$this->businessAccountId}/message_templates";

        try {
            $response = Http::withToken($this->accessToken)->get($url);

            if ($response->successful()) {
                return [
                    'success' => true,
                    'data' => $response->json(),
                    'business_account_id' => $this->businessAccountId
                ];
            }

            return [
                'success' => false,
                'message' => 'Failed to get templates',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'message' => 'Error getting templates',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Send template message
     */
    public function sendTemplateMessage(string $to, string $templateName, array $parameters = []): array
    {
        $this->init();
        $phoneNumberId = config('services.whatsapp.phone_number_id');
        $url = "{$this->baseUrl}/{$phoneNumberId}/messages";

        $payload = [
            'messaging_product' => 'whatsapp',
            'to' => $to,
            'type' => 'template',
            'template' => [
                'name' => $templateName,
                'language' => [
                    'code' => 'en_US'
                ]
            ]
        ];

        // Add parameters if provided
        if (!empty($parameters)) {
            $payload['template']['components'] = $parameters;
        }

        try {
            $response = Http::withToken($this->accessToken)
                ->post($url, $payload);

            if ($response->successful()) {
                return [
                    'success' => true,
                    'data' => $response->json(),
                    'message' => 'Template message sent successfully'
                ];
            }

            return [
                'success' => false,
                'message' => 'Failed to send template message',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'message' => 'Error sending template message',
                'error' => $e->getMessage()
            ];
        }
    }
}
