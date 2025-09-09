<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\WhatsAppTemplateRequest;
use App\Models\Tenant\WhatsAppTemplate;
use App\Services\WhatsAppTemplateService;
use App\Services\WhatsAppTemplateStoreService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class WhatsAppTemplateController extends Controller
{
    protected WhatsAppTemplateService $templateService;
    protected WhatsAppTemplateStoreService $storeService;

    public function __construct(
        WhatsAppTemplateService $templateService,
        WhatsAppTemplateStoreService $storeService
    ) {
        $this->templateService = $templateService;
        $this->storeService = $storeService;
    }

    /**
     * Get all templates
     */
    public function index(): JsonResponse
    {
        try {
            $templates = WhatsAppTemplate::orderBy('created_at', 'desc')->get();

            return $this->apiResponse(true, 'Templates retrieved successfully', $templates);

        } catch (\Exception $e) {
            return $this->apiResponse(false, 'Error retrieving templates', null, $e->getMessage());
        }
    }

    /**
     * Create new template
     */
    public function store(WhatsAppTemplateRequest $request): JsonResponse
    {
        try {
            $result = $this->storeService->createTemplate($request->validated());

            if ($result['success']) {
                return $this->apiResponse(
                    true, 
                    $result['message'], 
                    $result['data'], 
                    null, 
                    201
                );
            }

            return $this->apiResponse(
                false, 
                $result['message'], 
                null, 
                $result['error'] ?? null, 
                400
            );

        } catch (\Exception $e) {
            return $this->apiResponse(
                false, 
                'An unexpected error occurred', 
                null, 
                $e->getMessage(), 
                500
            );
        }
    }

    /**
     * Get specific template
     */
    public function show(WhatsAppTemplate $template): JsonResponse
    {
        try {
            return $this->apiResponse(true, 'Template retrieved successfully', $template);

        } catch (\Exception $e) {
            return $this->apiResponse(false, 'Error retrieving template', null, $e->getMessage());
        }
    }

    /**
     * Update template
     */
    public function update(WhatsAppTemplateRequest $request, WhatsAppTemplate $template): JsonResponse
    {
        try {
            $result = $this->storeService->updateTemplate($template, $request->validated());

            if ($result['success']) {
                return $this->apiResponse(true, $result['message'], $result['data']);
            }

            return $this->apiResponse(
                false, 
                $result['message'], 
                null, 
                $result['error'] ?? null, 
                400
            );

        } catch (\Exception $e) {
            return $this->apiResponse(
                false, 
                'An unexpected error occurred', 
                null, 
                $e->getMessage(), 
                500
            );
        }
    }

    /**
     * Delete template
     */
    public function destroy(WhatsAppTemplate $template): JsonResponse
    {
        try {
            $result = $this->storeService->deleteTemplate($template);

            if ($result['success']) {
                return $this->apiResponse(true, $result['message']);
            }

            return $this->apiResponse(
                false, 
                $result['message'], 
                null, 
                $result['error'] ?? null, 
                400
            );

        } catch (\Exception $e) {
            return $this->apiResponse(
                false, 
                'An unexpected error occurred', 
                null, 
                $e->getMessage(), 
                500
            );
        }
    }

    /**
     * Get template status from WhatsApp
     */
    public function getStatus(WhatsAppTemplate $template): JsonResponse
    {
        try {
            if (!$template->template_id) {
                return $this->apiResponse(false, 'Template not submitted to WhatsApp yet', null, null, 422);
            }

            $result = $this->templateService->getTemplateStatus($template->template_id);

            if ($result['success']) {
                $whatsappData = $result['data'];
                
                // Update local status based on WhatsApp response
                $template->update([
                    'status' => $whatsappData['status'] ?? $template->status
                ]);

                return $this->apiResponse(true, 'Template status retrieved successfully', $whatsappData);
            }

            return $this->apiResponse(
                false, 
                $result['message'], 
                null, 
                $result['error'] ?? null, 
                400
            );

        } catch (\Exception $e) {
            return $this->apiResponse(
                false, 
                'Error getting template status', 
                null, 
                $e->getMessage(), 
                500
            );
        }
    }

    /**
     * Send template message
     */
    public function sendMessage(Request $request, WhatsAppTemplate $template): JsonResponse
    {
        try {
            // Simple validation without Validator
            if (!$request->has('to')) {
                return $this->apiResponse(false, 'Phone number is required', null, null, 422);
            }

            if ($template->status !== WhatsAppTemplate::STATUS_APPROVED) {
                return $this->apiResponse(false, 'Template must be approved before sending', null, null, 422);
            }

            $result = $this->templateService->sendTemplateMessage(
                $request->input('to'),
                $template->name,
                $request->input('language', 'en_US'),
                $request->input('components', [])
            );

            if ($result['success']) {
                return $this->apiResponse(true, $result['message'], $result['data']);
            }

            return $this->apiResponse(
                false, 
                $result['message'], 
                null, 
                $result['error'] ?? null, 
                400
            );

        } catch (\Exception $e) {
            return $this->apiResponse(
                false, 
                'Error sending template message', 
                null, 
                $e->getMessage(), 
                500
            );
        }
    }

    /**
     * Sync templates from WhatsApp Cloud API
     */
    public function syncTemplates(): JsonResponse
    {
        try {
            $result = $this->templateService->getAllTemplates();

            if (!$result['success']) {
                return $this->apiResponse(
                    false, 
                    $result['message'], 
                    null, 
                    $result['error'] ?? null, 
                    400
                );
            }

            $whatsappTemplates = $result['data']['data'] ?? [];
            $syncedCount = 0;

            foreach ($whatsappTemplates as $whatsappTemplate) {
                $template = WhatsAppTemplate::where('name', $whatsappTemplate['name'])->first();
                
                if ($template) {
                    $template->update([
                        'template_id' => $whatsappTemplate['id'],
                        'status' => $whatsappTemplate['status'],
                        'language' => $whatsappTemplate['language']
                    ]);
                    $syncedCount++;
                }
            }

            return $this->apiResponse(true, "Synced {$syncedCount} templates", [
                'synced_count' => $syncedCount,
                'total_whatsapp_templates' => count($whatsappTemplates)
            ]);

        } catch (\Exception $e) {
            return $this->apiResponse(
                false, 
                'Error syncing templates', 
                null, 
                $e->getMessage(), 
                500
            );
        }
    }

    /**
     * Standard API response format
     */
    private function apiResponse(
        bool $success, 
        string $message, 
        $data = null, 
        $error = null, 
        int $statusCode = 200
    ): JsonResponse {
        $response = [
            'success' => $success,
            'message' => $message
        ];

        if ($data !== null) {
            $response['data'] = $data;
        }

        if ($error !== null) {
            $response['error'] = $error;
        }

        return response()->json($response, $statusCode);
    }
}