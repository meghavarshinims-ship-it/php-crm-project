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
     * Get only approved templates (Facebook approved)
     */
    public function getApprovedTemplates(): JsonResponse
    {
        try {
            $approvedTemplates = WhatsAppTemplate::where('status', WhatsAppTemplate::STATUS_APPROVED)
                ->orderBy('name')
                ->get(['id', 'name', 'language', 'category', 'components', 'template_id', 'status', 'created_at']);

            $templateData = $approvedTemplates->map(function ($template) {
                return [
                    'id' => $template->id,
                    'name' => $template->name,
                    'language' => $template->language,
                    'category' => $template->category,
                    'template_id' => $template->template_id,
                    'status' => $template->status,
                    'created_at' => $template->created_at,
                    'components_count' => count($template->components),
                    'has_variables' => $this->hasVariables($template->components),
                    'preview_text' => $this->getPreviewText($template->components)
                ];
            });

            return $this->apiResponse(true, 'Approved templates retrieved successfully', [
                'templates' => $templateData,
                'total' => $approvedTemplates->count()
            ]);

        } catch (\Exception $e) {
            return $this->apiResponse(false, 'Error retrieving approved templates', null, $e->getMessage());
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
     * Get template details for sending (only approved)
     */
    public function getTemplateForSending(WhatsAppTemplate $template): JsonResponse
    {
        try {
            if ($template->status !== WhatsAppTemplate::STATUS_APPROVED) {
                return $this->apiResponse(false, 'Template is not approved for sending', null, null, 422);
            }

            $templateData = [
                'id' => $template->id,
                'name' => $template->name,
                'language' => $template->language,
                'category' => $template->category,
                'template_id' => $template->template_id,
                'status' => $template->status,
                'components' => $template->components,
                'variables' => $this->extractVariables($template->components),
                'preview_text' => $this->getPreviewText($template->components),
                'usage_instructions' => $this->getUsageInstructions($template->components)
            ];

            return $this->apiResponse(true, 'Template details retrieved successfully', $templateData);

        } catch (\Exception $e) {
            return $this->apiResponse(false, 'Error retrieving template details', null, $e->getMessage());
        }
    }

    /**
     * Check if template components have variables
     */
    private function hasVariables(array $components): bool
    {
        foreach ($components as $component) {
            if (isset($component['text']) && preg_match('/\{\{\d+\}\}/', $component['text'])) {
                return true;
            }
            
            if (isset($component['buttons'])) {
                foreach ($component['buttons'] as $button) {
                    if (isset($button['url']) && preg_match('/\{\{\d+\}\}/', $button['url'])) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }

    /**
     * Get preview text from components
     */
    private function getPreviewText(array $components): string
    {
        $preview = '';
        
        foreach ($components as $component) {
            switch ($component['type']) {
                case 'HEADER':
                    if (isset($component['text'])) {
                        $preview .= $component['text'] . "\n\n";
                    }
                    break;
                    
                case 'BODY':
                    if (isset($component['text'])) {
                        $preview .= $component['text'] . "\n\n";
                    }
                    break;
                    
                case 'FOOTER':
                    if (isset($component['text'])) {
                        $preview .= $component['text'];
                    }
                    break;
            }
        }
        
        return trim($preview);
    }

    /**
     * Extract variables from template components
     */
    private function extractVariables(array $components): array
    {
        $variables = [];
        
        foreach ($components as $component) {
            $componentType = $component['type'];
            
            // Extract from text fields
            if (isset($component['text'])) {
                preg_match_all('/\{\{(\d+)\}\}/', $component['text'], $matches);
                foreach ($matches[1] as $variableNumber) {
                    $variables[] = [
                        'component_type' => $componentType,
                        'variable_number' => (int)$variableNumber,
                        'field' => 'text',
                        'description' => $this->getVariableDescription($componentType, 'text', $variableNumber)
                    ];
                }
            }
            
            // Extract from button URLs
            if (isset($component['buttons'])) {
                foreach ($component['buttons'] as $buttonIndex => $button) {
                    if (isset($button['url'])) {
                        preg_match_all('/\{\{(\d+)\}\}/', $button['url'], $matches);
                        foreach ($matches[1] as $variableNumber) {
                            $variables[] = [
                                'component_type' => $componentType,
                                'variable_number' => (int)$variableNumber,
                                'field' => 'url',
                                'button_index' => $buttonIndex,
                                'description' => $this->getVariableDescription($componentType, 'url', $variableNumber)
                            ];
                        }
                    }
                }
            }
        }
        
        // Sort by component type and variable number
        usort($variables, function($a, $b) {
            if ($a['component_type'] === $b['component_type']) {
                return $a['variable_number'] <=> $b['variable_number'];
            }
            
            $order = ['HEADER' => 1, 'BODY' => 2, 'FOOTER' => 3, 'BUTTONS' => 4];
            return $order[$a['component_type']] <=> $order[$b['component_type']];
        });
        
        return $variables;
    }

    /**
     * Get variable description
     */
    private function getVariableDescription(string $componentType, string $field, string $variableNumber): string
    {
        $descriptions = [
            'HEADER' => [
                'text' => "Header variable {$variableNumber}"
            ],
            'BODY' => [
                'text' => "Body variable {$variableNumber}"
            ],
            'FOOTER' => [
                'text' => "Footer variable {$variableNumber}"
            ],
            'BUTTONS' => [
                'url' => "Button URL variable {$variableNumber}"
            ]
        ];
        
        return $descriptions[$componentType][$field] ?? "Variable {$variableNumber}";
    }

    /**
     * Get usage instructions for template
     */
    private function getUsageInstructions(array $components): array
    {
        $instructions = [];
        $variables = $this->extractVariables($components);
        
        if (empty($variables)) {
            $instructions[] = "This template has no variables and can be sent as-is.";
        } else {
            $instructions[] = "This template requires the following variables:";
            
            foreach ($variables as $variable) {
                $instructions[] = "• {$variable['description']} ({{" . $variable['variable_number'] . "}})";
            }
        }
        
        return $instructions;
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