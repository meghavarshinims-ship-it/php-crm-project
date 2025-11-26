<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Services\MessageService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class WhatsAppWebhookController extends Controller
{
    protected MessageService $messageService;

    public function __construct(MessageService $messageService)
    {
        $this->messageService = $messageService;
    }

    /**
     * Handle WhatsApp webhook verification (GET request)
     */
    public function verify(Request $request)
    {
        $verifyToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'webhook_verify_token');;
        $mode = $request->get('hub_mode');
        $token = $request->get('hub_verify_token');
        $challenge = $request->get('hub_challenge');

        if ($mode && $token) {
            if ($mode === 'subscribe' && $token === $verifyToken) {
                Log::info('WhatsApp webhook verified successfully');
                return response($challenge, 200);
            } else {
                Log::warning('WhatsApp webhook verification failed', [
                    'provided_token' => $token,
                    'expected_token' => $verifyToken
                ]);
                return response('Forbidden', 403);
            }
        }

        return response('Bad Request', 400);
    }

    /**
     * Handle incoming WhatsApp messages (POST request)
     */
    public function handleWebhook(Request $request): JsonResponse
    {
        $body = $request->all();

        // $payload = json_encode($body);
        // $appSecret = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_secret');
        // $signature = 'sha256=' . hash_hmac('sha256', $request->getContent(), $appSecret);
        // echo "Use this signature in x-hub-signature-256 header:\n";
        // echo $signature;exit;
        
        Log::info('WhatsApp webhook received Livessss', ['payload' => $body]);

        // Verify the request is from Meta
        if (!$this->verifyWebhookSignature($request)) {
            Log::warning('WhatsApp webhook signature verification failed');
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        try {
            // Process the webhook data
            if (isset($body['entry']) && is_array($body['entry'])) {
                foreach ($body['entry'] as $entry) {
                    $this->processWebhookEntry($entry);
                }
            }elseif (isset($body['field']) && $body['field'] === 'messages' && isset($body['value'])) {
                $this->processMessageChange($body['value']);
            }elseif (isset($body['field']) && $body['field'] === 'message_template_status_update' && isset($body['value'])) {
                $this->processTemplateStatusUpdate($body['value']);
            }

            return response()->json(['status' => 'success'], 200);

        } catch (\Exception $e) {
            Log::error('Error processing WhatsApp webhook', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json(['error' => 'Internal server error'], 500);
        }
    }

    /**
     * Process individual webhook entry
     */
    private function processWebhookEntry(array $entry): void
    {
        if (!isset($entry['changes']) || !is_array($entry['changes'])) {
            return;
        }

        foreach ($entry['changes'] as $change) {
            if ($change['field'] === 'messages') {
                $this->processMessageChange($change['value']);
            }
        }
    }

    /**
     * Process message changes from webhook
     */
    private function processMessageChange(array $value): void
    {
        // Process incoming messages
        if (isset($value['messages']) && is_array($value['messages'])) {
            foreach ($value['messages'] as $message) {
                $this->processIncomingMessage($message, $value);
            }
        }

        // Process message status updates
        if (isset($value['statuses']) && is_array($value['statuses'])) {
            foreach ($value['statuses'] as $status) {
                $this->processMessageStatus($status);
            }
        }

        if (isset($value['event']) && isset($value['message_template_id'])) {
            $this->processTemplateStatusUpdate($value);
        }
    }

    /**
     * Process incoming WhatsApp message
     */
    private function processIncomingMessage(array $message, array $value): void
    {
        $phoneNumber = $message['from'] ?? '';
        $messageText = '';
        $messageType = $message['type'] ?? 'unknown';

        // Extract message text based on type
        switch ($messageType) {
            case 'text':
                $messageText = $message['text']['body'] ?? '';
                break;
            case 'image':
            case 'video':
            case 'audio':
            case 'document':
                $messageText = $message[$messageType]['caption'] ?? '[Media file]';
                break;
            default:
                $messageText = '[Unsupported message type]';
        }

        Log::info('Processing incoming WhatsApp message', [
            'from' => $phoneNumber,
            'type' => $messageType,
            'text' => $messageText,
            'message_id' => $message['id'] ?? 'unknown'
        ]);

        // Find the tenant and contact
        $tenantContact = $this->messageService->findTenantByPhoneNumber($phoneNumber);
        
        if (!$tenantContact) {
            Log::info('No tenant found for WhatsApp message', [
                'phone_number' => $phoneNumber,
                'message_id' => $message['id'] ?? 'unknown'
            ]);
            return;
        }

        // Switch to tenant database
        $this->messageService->switchToTenantDatabase($tenantContact['company']);

        try {
            $contact = $tenantContact['contact'];

            // Create message log entry
            $messageLog = $contact->messageLogs()->create([
                'type' => \App\Models\Tenant\MessageLog::TYPE_WHATSAPP,
                'to' => $value['metadata']['phone_number_id'] ?? '',
                'message' => $messageText,
                'status' => true,
                'response' => json_encode([
                    'whatsapp_message_id' => $message['id'] ?? '',
                    'from' => $phoneNumber,
                    'type' => $messageType,
                    'timestamp' => $message['timestamp'] ?? now()->timestamp,
                    'processed_at' => now()->toISOString(),
                    'processed_by' => 'webhook'
                ]),
                'direction' => 'incoming',
                'is_read' => false,
            ]);

            // Contact::disableAuditing();
            //     $contact?->update([
            //         "last_contacted_at" => now()
            //     ]);
            // Contact::enableAuditing();

            Log::info('WhatsApp message saved to database', [
                'tenant' => $tenantContact['company']->identifier,
                'contact_id' => $contact->id,
                'message_log_id' => $messageLog->id,
                'whatsapp_message_id' => $message['id'] ?? ''
            ]);

        } finally {
            $this->messageService->resetToMasterDatabase();
        }
    }

    /**
     * Handle WhatsApp template status update
     */
    private function processTemplateStatusUpdate(array $value): void
    {
        $templateId = $value['message_template_id'] ?? null;
        $templateName = $value['message_template_name'] ?? null;
        $status = $value['event'] ?? null;
        $language = $value['message_template_language'] ?? null;
        $reason = $value['reason'] ?? null;

        Log::info('Processing WhatsApp template status update', [
            'template_id' => $templateId,
            'template_name' => $templateName,
            'status' => $status,
            'language' => $language,
            'reason' => $reason
        ]);

        // Update your template status in the database
        if ($templateId && $templateName && $status) {
            $template = \App\Models\Tenant\WhatsAppTemplate::where('template_id', $templateId)
                ->orWhere('name', $templateName)
                ->first();

            if ($template) {
                $template->status = $status;
                $template->rejection_reason = $reason;
                $template->save();

                Log::info('WhatsApp template status updated in database', [
                    'template_id' => $templateId,
                    'status' => $status,
                    'reason' => $reason
                ]);
            } else {
                Log::warning('WhatsApp template not found for status update', [
                    'template_id' => $templateId,
                    'template_name' => $templateName
                ]);
            }
        }
    }

    /**
     * Process message status updates (delivered, read, etc.)
     */
    private function processMessageStatus(array $status): void
    {
        $messageId = $status['id'] ?? '';
        $statusType = $status['status'] ?? '';
        $recipientId = $status['recipient_id'] ?? '';

        Log::info('Processing WhatsApp message status', [
            'message_id' => $messageId,
            'status' => $statusType,
            'recipient_id' => $recipientId
        ]);

        // You can update message delivery status here if needed
        // This would require storing the WhatsApp message ID when sending messages
    }

    /**
     * Verify webhook signature from Meta
     */
    private function verifyWebhookSignature(Request $request): bool
    {
        $signature = $request->header('x-hub-signature-256');
        $appSecret = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_secret');
        Log::warning($signature.' app Secret '.$appSecret);
        if (!$signature || !$appSecret) {
            return false;
        }

        $expectedSignature = 'sha256=' . hash_hmac('sha256', $request->getContent(), $appSecret);

        return hash_equals($expectedSignature, $signature);
    }
}