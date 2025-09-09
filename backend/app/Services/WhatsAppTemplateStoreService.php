<?php

namespace App\Services;

use App\Models\Tenant\WhatsAppTemplate;
use Illuminate\Support\Facades\Log;

class WhatsAppTemplateStoreService
{
    protected WhatsAppTemplateService $templateService;

    public function __construct(WhatsAppTemplateService $templateService)
    {
        $this->templateService = $templateService;
    }

    /**
     * Create and store WhatsApp template
     */
    public function createTemplate(array $data): array
    {
        try {
          
            // Create template in database
            $template = WhatsAppTemplate::create([
                'name' => $data['name'],
                'language' => $data['language'] ?? 'en_US',
                'category' => $data['category'],
                'components' => $data['components'],
                'status' => WhatsAppTemplate::STATUS_PENDING
            ]);

            Log::info('WhatsApp template created in database', [
                'template_id' => $template->id,
                'name' => $template->name
            ]);

            // Submit to WhatsApp Cloud API
            $whatsappResult = $this->templateService->createTemplate($template);

            if ($whatsappResult['success']) {
                return [
                    'success' => true,
                    'message' => 'Template created and submitted for approval',
                    'data' => $template->fresh()
                ];
            }

            // If WhatsApp API failed, delete the local template
            $template->delete();

            Log::error('WhatsApp template submission failed, local template deleted', [
                'template_name' => $data['name'],
                'error' => $whatsappResult['error'] ?? 'Unknown error'
            ]);

            return [
                'success' => false,
                'message' => $whatsappResult['message'] ?? 'Failed to submit template to WhatsApp',
                'error' => $whatsappResult['error'] ?? null
            ];

        } catch (\Exception $e) {
            Log::error('Error in WhatsApp template creation process', [
                'template_name' => $data['name'] ?? 'unknown',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return [
                'success' => false,
                'message' => 'An unexpected error occurred while creating template',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Update existing template
     */
    public function updateTemplate(WhatsAppTemplate $template, array $data): array
    {
        try {
            // Check if template can be updated
            if ($template->status === WhatsAppTemplate::STATUS_APPROVED) {
                return [
                    'success' => false,
                    'message' => 'Cannot update approved template'
                ];
            }

            // Update template
            $updateData = array_filter([
                'name' => $data['name'] ?? null,
                'language' => $data['language'] ?? null,
                'category' => $data['category'] ?? null,
                'components' => $data['components'] ?? null
            ], function($value) {
                return $value !== null;
            });

            $template->update($updateData);

            Log::info('WhatsApp template updated', [
                'template_id' => $template->id,
                'updated_fields' => array_keys($updateData)
            ]);

            return [
                'success' => true,
                'message' => 'Template updated successfully',
                'data' => $template->fresh()
            ];

        } catch (\Exception $e) {
            Log::error('Error updating WhatsApp template', [
                'template_id' => $template->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'An error occurred while updating template',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Delete template
     */
    public function deleteTemplate(WhatsAppTemplate $template): array
    {
        try {
            // Delete from WhatsApp Cloud API if it has template_id
            if ($template->template_id) {
                $result = $this->templateService->deleteTemplate($template->template_id, $template->name);
                
                if (!$result['success']) {
                    return [
                        'success' => false,
                        'message' => $result['message'] ?? 'Failed to delete template from WhatsApp',
                        'error' => $result['error'] ?? null
                    ];
                }
            }

            // Delete from local database
            $templateName = $template->name;
            $template->delete();

            Log::info('WhatsApp template deleted successfully', [
                'template_name' => $templateName
            ]);

            return [
                'success' => true,
                'message' => 'Template deleted successfully'
            ];

        } catch (\Exception $e) {
            Log::error('Error deleting WhatsApp template', [
                'template_id' => $template->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'An error occurred while deleting template',
                'error' => $e->getMessage()
            ];
        }
    }
}