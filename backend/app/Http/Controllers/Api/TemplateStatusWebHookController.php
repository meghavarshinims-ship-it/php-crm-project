<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\WhatsAppTemplate;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class TemplateStatusWebHookController extends Controller
{
    /**
     * Handle WhatsApp webhook verification (GET request)
     */
    public function verify(Request $request): JsonResponse
    {
        $mode = $request->query('hub_mode');
        $token = $request->query('hub_verify_token');
        $challenge = $request->query('hub_challenge');

        // Verify the webhook token
        $verifyToken = config('services.meta.webhook_verify_token');

        if ($mode === 'subscribe' && $token === $verifyToken) {
            Log::info('WhatsApp webhook verified successfully');
            return apiResponse($challenge, 200);
        }

        Log::warning('WhatsApp webhook verification failed', [
            'mode' => $mode,
            'token' => $token,
            'expected_token' => $verifyToken
        ]);

        return apiResponse('Forbidden', 403);
    }

    /**
     * Handle WhatsApp webhook events (POST request)
     */
    public function handleWebhook(Request $request): JsonResponse
    {
        try {
            $payload = $request->all();
            
            Log::info('WhatsApp webhook received', [
                'payload' => $payload,
                'headers' => $request->headers->all()
            ]);

            // Verify webhook signature
            if (!$this->verifySignature($request)) {
                Log::warning('WhatsApp webhook signature verification failed');
                return response()->json(['error' => 'Invalid signature'], 403);
            }

            // Process webhook entries
            if (isset($payload['entry']) && is_array($payload['entry'])) {
                foreach ($payload['entry'] as $entry) {
                    $this->processWebhookEntry($entry);
                }
            }

            return response()->json(['status' => 'success'], 200);

        } catch (\Exception $e) {
            Log::error('Error processing WhatsApp webhook', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'payload' => $request->all()
            ]);

            return response()->json(['error' => 'Internal server error'], 500);
        }
    }

    /**
     * Process individual webhook entry
     */
    private function processWebhookEntry(array $entry): void
    {
        try {
            if (!isset($entry['changes']) || !is_array($entry['changes'])) {
                return;
            }

            foreach ($entry['changes'] as $change) {
                if (isset($change['field']) && $change['field'] === 'message_template_status_update') {
                    $this->handleTemplateStatusUpdate($change['value']);
                }
            }

        } catch (\Exception $e) {
            Log::error('Error processing webhook entry', [
                'error' => $e->getMessage(),
                'entry' => $entry
            ]);
        }
    }

    /**
     * Handle template status update
     */
    private function handleTemplateStatusUpdate(array $value): void
    {
        try {
            $templateId = $value['message_template_id'] ?? null;
            $templateName = $value['message_template_name'] ?? null;
            $templateLanguage = $value['message_template_language'] ?? null;
            $event = $value['event'] ?? null;
            $reason = $value['reason'] ?? null;

            Log::info('Processing template status update', [
                'template_id' => $templateId,
                'template_name' => $templateName,
                'language' => $templateLanguage,
                'event' => $event,
                'reason' => $reason
            ]);

            if (!$templateId || !$templateName || !$event) {
                Log::warning('Invalid template status update payload', [
                    'missing_fields' => [
                        'template_id' => !$templateId,
                        'template_name' => !$templateName,
                        'event' => !$event
                    ]
                ]);
                return;
            }

            // Find the template in our database
            $template = WhatsAppTemplate::where('name', $templateName)
                ->when($templateLanguage, function ($query) use ($templateLanguage) {
                    return $query->where('language', $templateLanguage);
                })
                ->first();

            if (!$template) {
                Log::warning('Template not found in database', [
                    'template_name' => $templateName,
                    'language' => $templateLanguage
                ]);
                return;
            }

            // Map Facebook events to our status constants
            $newStatus = $this->mapEventToStatus($event);

            if (!$newStatus) {
                Log::warning('Unknown template status event', [
                    'event' => $event,
                    'template_name' => $templateName
                ]);
                return;
            }

            // Update template status
            $oldStatus = $template->status;
            $updateData = [
                'status' => $newStatus,
                'template_id' => $templateId,
            ];

            // Add rejection reason if applicable
            if ($event === 'REJECTED' && $reason) {
                $updateData['rejection_reason'] = $reason;
            }

            $template->update($updateData);

            Log::info('Template status updated successfully', [
                'template_id' => $template->id,
                'template_name' => $templateName,
                'old_status' => $oldStatus,
                'new_status' => $newStatus,
                'whatsapp_template_id' => $templateId,
                'reason' => $reason
            ]);

            // Trigger any additional actions based on status change
            $this->handleStatusChangeActions($template, $oldStatus, $newStatus, $reason);

        } catch (\Exception $e) {
            Log::error('Error handling template status update', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'value' => $value
            ]);
        }
    }

    /**
     * Map Facebook event to our status constants
     */
    private function mapEventToStatus(string $event): ?string
    {
        $statusMap = [
            'APPROVED' => WhatsAppTemplate::STATUS_APPROVED,
            'REJECTED' => WhatsAppTemplate::STATUS_REJECTED,
            'PENDING' => WhatsAppTemplate::STATUS_PENDING,
            'PENDING_DELETION' => WhatsAppTemplate::STATUS_PENDING,
            'DELETED' => WhatsAppTemplate::STATUS_REJECTED,
            'DISABLED' => WhatsAppTemplate::STATUS_REJECTED,
            'PAUSED' => WhatsAppTemplate::STATUS_PENDING,
            'LIMIT_EXCEEDED' => WhatsAppTemplate::STATUS_REJECTED,
        ];

        return $statusMap[$event] ?? null;
    }

    /**
     * Handle additional actions based on status change
     */
    private function handleStatusChangeActions(
        WhatsAppTemplate $template, 
        string $oldStatus, 
        string $newStatus, 
        ?string $reason
    ): void {
        try {
            // Send notification for status change
            if ($oldStatus !== $newStatus) {
                $this->sendStatusChangeNotification($template, $oldStatus, $newStatus, $reason);
            }

            // Handle specific status changes
            switch ($newStatus) {
                case WhatsAppTemplate::STATUS_APPROVED:
                    $this->handleTemplateApproved($template);
                    break;
                    
                case WhatsAppTemplate::STATUS_REJECTED:
                    $this->handleTemplateRejected($template, $reason);
                    break;
            }

        } catch (\Exception $e) {
            Log::error('Error handling status change actions', [
                'error' => $e->getMessage(),
                'template_id' => $template->id
            ]);
        }
    }

    /**
     * Handle template approved
     */
    private function handleTemplateApproved(WhatsAppTemplate $template): void
    {
        Log::info('Template approved', [
            'template_id' => $template->id,
            'template_name' => $template->name
        ]);

        // You can add additional logic here, such as:
        // - Send notification to admins
        // - Update cache
        // - Trigger automated campaigns
    }

    /**
     * Handle template rejected
     */
    private function handleTemplateRejected(WhatsAppTemplate $template, ?string $reason): void
    {
        Log::warning('Template rejected', [
            'template_id' => $template->id,
            'template_name' => $template->name,
            'reason' => $reason
        ]);

        // You can add additional logic here, such as:
        // - Send notification to template creator
        // - Log rejection reason
        // - Suggest template improvements
    }

    /**
     * Send status change notification
     */
    private function sendStatusChangeNotification(
        WhatsAppTemplate $template, 
        string $oldStatus, 
        string $newStatus, 
        ?string $reason
    ): void {
        try {
            // You can implement notification logic here
            // For example: send email, create in-app notification, etc.
            
            Log::info('Template status change notification', [
                'template_id' => $template->id,
                'template_name' => $template->name,
                'old_status' => $oldStatus,
                'new_status' => $newStatus,
                'reason' => $reason
            ]);

        } catch (\Exception $e) {
            Log::error('Error sending status change notification', [
                'error' => $e->getMessage(),
                'template_id' => $template->id
            ]);
        }
    }

    /**
     * Verify webhook signature
     */
    private function verifySignature(Request $request): bool
    {
        try {
            $signature = $request->header('X-Hub-Signature-256');
            $payload = $request->getContent();
            $appSecret = config('services.meta.app_secret');

            if (!$signature || !$appSecret) {
                return false;
            }

            $expectedSignature = 'sha256=' . hash_hmac('sha256', $payload, $appSecret);
            
            return hash_equals($expectedSignature, $signature);

        } catch (\Exception $e) {
            Log::error('Error verifying webhook signature', [
                'error' => $e->getMessage()
            ]);
            
            return false;
        }
    }

    /**
     * Get webhook status and statistics
     */
    public function getWebhookStatus(): JsonResponse
    {
        try {
            $stats = [
                'total_templates' => WhatsAppTemplate::count(),
                'approved_templates' => WhatsAppTemplate::where('status', WhatsAppTemplate::STATUS_APPROVED)->count(),
                'pending_templates' => WhatsAppTemplate::where('status', WhatsAppTemplate::STATUS_PENDING)->count(),
                'rejected_templates' => WhatsAppTemplate::where('status', WhatsAppTemplate::STATUS_REJECTED)->count(),
                'recent_updates' => WhatsAppTemplate::orderBy('updated_at', 'desc')
                    ->limit(10)
                    ->get(['id', 'name', 'status', 'updated_at']),
                'webhook_config' => [
                    'verify_token_configured' => !empty(config('services.meta.webhook_verify_token')),
                    'app_secret_configured' => !empty(config('services.meta.app_secret'))
                ]
            ];

            return apiResponse(200, 'Webhook status retrieved successfully', $stats);

        } catch (\Exception $e) {
            return apiResponse(500, 'Error retrieving webhook status', [
                'error' => $e->getMessage()
            ]);
        }
    }
}