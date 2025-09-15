<?php

namespace App\Services;

use App\Models\Tenant\WhatsAppTemplate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\UploadedFile;
use App\Models\Tenant\Integration;
use App\Models\Tenant\WhatsAppPhoneNumber;
use Illuminate\Support\Facades\Http;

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
            // Process components and handle file uploads
            $processedComponents = $this->processComponents($data['components'] ?? []);

            // Log processed components to see what's being sent to WhatsApp
            Log::info('Processed components for WhatsApp', [
                'components' => $processedComponents
            ]);

            // Create template in database
            $template = WhatsAppTemplate::create([
                'name' => $data['name'],
                'language' => $data['language'] ?? 'en_US',
                'category' => $data['category'],
                'components' => $processedComponents,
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

            // If WhatsApp API failed, delete uploaded files and local template
            $this->cleanupUploadedFiles($processedComponents);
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
     * Process template components and handle file uploads
     */
    private function processComponents(array $components): array
    {
        $processedComponents = [];

        foreach ($components as $component) {
            $processedComponent = $component;

            // Handle header components with media
            if ($component['type'] === 'HEADER' && isset($component['format'])) {
                switch ($component['format']) {
                    case 'IMAGE':
                    case 'VIDEO':
                    case 'DOCUMENT':
                        // Check if file is uploaded
                        if (isset($component['example']['header_handle'][0]) && 
                            $component['example']['header_handle'][0] instanceof UploadedFile) {
                            
                            $mediaResult = $this->uploadMediaToFacebook(
                                $component['example']['header_handle'][0],
                                $component['format']
                            );

                            if ($mediaResult['success']) {
                                // Set the upload handle
                                $processedComponent['example']['header_handle'] = [$mediaResult['upload_handle']];
                                
                                Log::info('Media uploaded to Facebook and handle set for template', [
                                    'upload_handle' => $mediaResult['upload_handle'],
                                    'component' => $processedComponent
                                ]);
                            } else {
                                throw new \Exception('Failed to upload media to Facebook: ' . ($mediaResult['error'] ?? 'Unknown error'));
                            }
                        } else {
                            throw new \Exception("Header component with format {$component['format']} requires a file upload in example.header_handle[0]");
                        }
                        break;

                    case 'TEXT':
                        // TEXT headers can have example text
                        if (isset($component['example']['header_text'])) {
                            $processedComponent['example']['header_text'] = $component['example']['header_text'];
                        }
                        break;

                    case 'LOCATION':
                        // For location headers, WhatsApp API expects a string reference, not location data
                        if (isset($component['example']['header_handle'][0])) {
                            if (is_array($component['example']['header_handle'][0])) {
                                // If location data is provided, we can store it separately but don't add it to the component
                                $locationData = $component['example']['header_handle'][0];
                                
                                // Log the location data for reference (don't store in component)
                                Log::info('Location data received for template', [
                                    'location_data' => [
                                        'latitude' => $locationData['latitude'] ?? null,
                                        'longitude' => $locationData['longitude'] ?? null,
                                        'name' => $locationData['name'] ?? null,
                                        'address' => $locationData['address'] ?? null
                                    ]
                                ]);
                                
                                // WhatsApp API expects a string reference for header_handle
                                $processedComponent['example']['header_handle'][0] = 'location_example';
                                
                                // Remove the location_data field - don't add it to the component
                                // $processedComponent['location_data'] = [...]; // Remove this line
                                
                            } elseif (is_string($component['example']['header_handle'][0])) {
                                // If already a string, keep it as is
                                $processedComponent['example']['header_handle'][0] = $component['example']['header_handle'][0];
                            } else {
                                throw new \Exception('Header component with LOCATION format requires location data or string reference in example.header_handle[0]');
                            }
                        } else {
                            throw new \Exception('Header component with LOCATION format requires header_handle[0]');
                        }
                        break;
                }
            }

            $processedComponents[] = $processedComponent;
        }

        return $processedComponents;
    }

    /**
     * Upload media file to Facebook using the upload session approach
     */
    private function uploadMediaToFacebook(UploadedFile $file, string $type): array
    {
        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            $activeWhatsAppNumber = WhatsAppPhoneNumber::where('is_active', true)->first();

            if (!$activeWhatsAppNumber || !$accessToken) {
                return [
                    'success' => false,
                    'error' => 'WhatsApp configuration not found'
                ];
            }

            $appId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_id'); // You need to add this to your config

            // Step 1: Start upload session
            $uploadSessionResult = $this->startUploadSession($appId, $file, $accessToken);

            if (!$uploadSessionResult['success']) {
                return $uploadSessionResult;
            }

            $uploadSessionId = $uploadSessionResult['upload_session_id'];

            // Step 2: Upload the file
            $uploadResult = $this->uploadFileToSession($uploadSessionId, $file, $accessToken);

            if (!$uploadResult['success']) {
                return $uploadResult;
            }

            return [
                'success' => true,
                'upload_session_id' => $uploadSessionId,
                'upload_handle' => $uploadResult['upload_handle']
            ];
        } catch (\Exception $e) {
            Log::error('Error uploading media to Facebook', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Start upload session
     */
    private function startUploadSession(string $appId, UploadedFile $file, string $accessToken): array
    {
        try {
            $url = "https://graph.facebook.com/v23.0/{$appId}/uploads";

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->post($url, [
                'file_name' => $file->getClientOriginalName(),
                'file_length' => $file->getSize(),
                'file_type' => $file->getMimeType(),
            ]);

            $responseData = $response->json();

            Log::info('Facebook upload session started', [
                'status' => $response->status(),
                'response' => $responseData
            ]);

            if ($response->successful() && isset($responseData['id'])) {
                return [
                    'success' => true,
                    'upload_session_id' => $responseData['id']
                ];
            }

            return [
                'success' => false,
                'error' => $responseData['error']['message'] ?? 'Failed to start upload session'
            ];
        } catch (\Exception $e) {
            Log::error('Error starting upload session', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Upload file to session
     */
    private function uploadFileToSession(string $uploadSessionId, UploadedFile $file, string $accessToken): array
    {
        try {
            $url = "https://graph.facebook.com/v23.0/{$uploadSessionId}";

            // Use file stream instead of getContent() to handle large files
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
                'file_offset' => '0',
            ])->attach(
                'file',
                fopen($file->getRealPath(), 'r'), // Use file stream instead of getContent()
                $file->getClientOriginalName(),
                ['Content-Type' => $file->getMimeType()]
            )->post($url);

            $responseData = $response->json();

            Log::info('Facebook file upload completed', [
                'status' => $response->status(),
                'response' => $responseData
            ]);

            if ($response->successful() && isset($responseData['h'])) {
                return [
                    'success' => true,
                    'upload_handle' => $responseData['h']
                ];
            }

            return [
                'success' => false,
                'error' => $responseData['error']['message'] ?? 'Failed to upload file'
            ];
        } catch (\Exception $e) {
            Log::error('Error uploading file to session', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Clean up uploaded files if template creation fails
     */
    private function cleanupUploadedFiles(array $components): void
    {
        foreach ($components as $component) {
            if ($component['type'] === 'HEADER' && isset($component['local_file_path'])) {
                $localPath = $component['local_file_path'];

                if (is_string($localPath) && str_starts_with($localPath, '/storage/')) {
                    $relativePath = str_replace('/storage/', '', $localPath);
                    if (Storage::disk('public')->exists($relativePath)) {
                        Storage::disk('public')->delete($relativePath);
                    }
                }
            }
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
                Log::info('Attempting to update approved template', [
                    'template_id' => $template->id,
                    'template_name' => $template->name
                ]);

                // For approved templates, we can still update them but they'll go back to pending
            }

            // Prepare update data for Facebook
            $updateData = array_filter([
                'name' => $data['name'] ?? null,
                'language' => $data['language'] ?? null,
                'category' => $data['category'] ?? null,
                'components' => $data['components'] ?? null
            ], function ($value) {
                return $value !== null;
            });

            // If template has Facebook template_id, update on Facebook first
            if ($template->template_id) {
                $templateData = [
                    'name' => $data['name'] ?? $template->name,
                    'language' => $data['language'] ?? $template->language,
                    'category' => $data['category'] ?? $template->category,
                    'components' => $data['components'] ?? $template->components
                ];

                $facebookResult = $this->templateService->editTemplate($template->template_id, $templateData);

                if ($facebookResult['success']) {
                    // Only update locally if Facebook update was successful
                    $localUpdateData = $updateData;
                    $localUpdateData['status'] = WhatsAppTemplate::STATUS_PENDING; // Reset to pending since it's resubmitted

                    $template->update($localUpdateData);

                    Log::info('Template updated on Facebook and locally', [
                        'template_id' => $template->id,
                        'facebook_template_id' => $template->template_id,
                        'updated_fields' => array_keys($updateData)
                    ]);

                    return [
                        'success' => true,
                        'message' => 'Template updated on Facebook and locally. Resubmitted for approval.',
                        'data' => $template->fresh()
                    ];
                }

                // If Facebook update failed, don't update locally
                Log::error('Failed to update template on Facebook, not updating locally', [
                    'template_id' => $template->id,
                    'facebook_error' => $facebookResult['error'] ?? 'Unknown error'
                ]);

                return [
                    'success' => false,
                    'message' => 'Failed to update template on Facebook: ' . ($facebookResult['message'] ?? 'Unknown error'),
                    'error' => $facebookResult['error'] ?? null
                ];
            }

            // If no Facebook template_id, try to create new template on Facebook first
            $templateData = [
                'name' => $data['name'] ?? $template->name,
                'language' => $data['language'] ?? $template->language,
                'category' => $data['category'] ?? $template->category,
                'components' => $data['components'] ?? $template->components
            ];

            $facebookResult = $this->templateService->createTemplate((object) $templateData);

            if ($facebookResult['success']) {
                // Only update locally if Facebook submission was successful
                $localUpdateData = $updateData;
                $localUpdateData['status'] = WhatsAppTemplate::STATUS_PENDING;

                $template->update($localUpdateData);

                Log::info('Template submitted to Facebook and updated locally', [
                    'template_id' => $template->id,
                    'updated_fields' => array_keys($updateData)
                ]);

                return [
                    'success' => true,
                    'message' => 'Template updated and submitted to Facebook for approval',
                    'data' => $template->fresh()
                ];
            }

            // If Facebook submission failed, don't update locally
            Log::error('Failed to submit updated template to Facebook, not updating locally', [
                'template_id' => $template->id,
                'facebook_error' => $facebookResult['error'] ?? 'Unknown error'
            ]);

            return [
                'success' => false,
                'message' => 'Failed to submit updated template to Facebook: ' . ($facebookResult['message'] ?? 'Unknown error'),
                'error' => $facebookResult['error'] ?? null
            ];
        } catch (\Exception $e) {
            Log::error('Error updating WhatsApp template', [
                'template_id' => $template->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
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
