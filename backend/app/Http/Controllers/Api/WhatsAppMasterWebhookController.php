<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Services\MessageService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class WhatsAppMasterWebhookController extends Controller
{
    protected MessageService $messageService;

    public function __construct(MessageService $messageService)
    {
        $this->messageService = $messageService;
    }

    /**
     * Handle WhatsApp webhook verification (GET request)
     */
    public function verifyMaster(Request $request)
    {
       
        // Use a global verify token from config
        $verifyToken = config('services.meta.webhook_verify_token', 'GHJSHUECCN13534FHCLDCfhsy');
        $mode = $request->get('hub_mode');
        $token = $request->get('hub_verify_token');
        $challenge = $request->get('hub_challenge');

        if ($mode && $token) {
            if ($mode === 'subscribe' && $token === $verifyToken) {
                Log::info('WhatsApp master webhook verified successfully');
                return response($challenge, 200);
            } else {
                Log::warning('WhatsApp master webhook verification failed', [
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
    public function handleMasterWebhook(Request $request): JsonResponse
    {
        $body = $request->all();
        
        Log::info('WhatsApp master webhook received', ['payload' => $body]);

        // Verify the request is from Meta
        if (!$this->verifyWebhookSignature($request)) {
            Log::warning('WhatsApp master webhook signature verification failed');
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        try {
            // Process the webhook data
            if (isset($body['entry']) && is_array($body['entry'])) {
                foreach ($body['entry'] as $entry) {
                    $this->processWebhookEntry($entry);
                }
            } elseif (isset($body['field']) && $body['field'] === 'messages' && isset($body['value'])) {
                $this->processMessageChange($body['value']);
            } elseif (isset($body['field']) && $body['field'] === 'message_template_status_update' && isset($body['value'])) {
                $this->processTemplateStatusUpdate($body['value']);
            }

            return response()->json(['status' => 'success'], 200);

        } catch (\Exception $e) {
            Log::error('Error processing WhatsApp master webhook', [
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
        // Extract business account ID to find the correct tenant
        $businessAccountId = $entry['id'] ?? null;
        
        if (!$businessAccountId) {
            Log::warning('No business account ID in webhook entry');
            return;
        }

        // Find tenant by business account ID
        $company = $this->findTenantByBusinessAccountId($businessAccountId);
        
        if (!$company) {
            Log::warning('No tenant found for business account ID', [
                'business_account_id' => $businessAccountId
            ]);
            return;
        }

        Log::info('Found tenant for webhook processing', [
            'business_account_id' => $businessAccountId,
            'tenant' => $company->identifier,
            'company_id' => $company->id
        ]);

        if (!isset($entry['changes']) || !is_array($entry['changes'])) {
            return;
        }

        foreach ($entry['changes'] as $change) {
            if ($change['field'] === 'messages') {
                $this->processMessageChangeForTenant($change['value'], $company);
            } elseif ($change['field'] === 'message_template_status_update') {
                $this->processTemplateStatusUpdateForTenant($change['value'], $company);
            }
        }
    }

    /**
     * Process message changes from webhook for specific tenant
     */
    private function processMessageChangeForTenant(array $value, Company $company): void
    {
        // Switch to tenant database
        $this->messageService->switchToTenantDatabase($company);

        try {
            // Process incoming messages
            if (isset($value['messages']) && is_array($value['messages'])) {
                foreach ($value['messages'] as $message) {
                    $this->processIncomingMessage($message, $value, $company);
                }
            }

            // Process message status updates
            if (isset($value['statuses']) && is_array($value['statuses'])) {
                foreach ($value['statuses'] as $status) {
                    $this->processMessageStatus($status, $company);
                }
            }

            if (isset($value['event']) && isset($value['message_template_id'])) {
                $this->processTemplateStatusUpdate($value, $company);
            }

        } finally {
            $this->messageService->resetToMasterDatabase();
        }
    }

    /**
     * Process message changes from webhook (legacy method)
     */
    private function processMessageChange(array $value): void
    {
        // This method is for backward compatibility
        // Try to extract business account ID from metadata
        $businessAccountId = $value['metadata']['phone_number_id'] ?? null;
        
        if (!$businessAccountId) {
            Log::warning('No business account ID in message change value');
            return;
        }

        // Find tenant and process
        $company = $this->findTenantByBusinessAccountId($businessAccountId);
        
        if ($company) {
            $this->processMessageChangeForTenant($value, $company);
        }
    }

    /**
     * Process incoming WhatsApp message for specific tenant
     */
    private function processIncomingMessage(array $message, array $value, Company $company): void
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

        Log::info('Processing incoming WhatsApp message for tenant', [
            'tenant' => $company->identifier,
            'from' => $phoneNumber,
            'type' => $messageType,
            'text' => $messageText,
            'message_id' => $message['id'] ?? 'unknown'
        ]);

        // Find contact in tenant database
        $contact = Contact::where('phone_no', $phoneNumber)->first();

        if (!$contact) {
            Log::info('No Contact Found for WhatsApp message', [
                'tenant' => $company->identifier,
                'phone' => $phoneNumber
            ]);
        }else{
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
                    'processed_by' => 'webhook',
                    'business_account_id' => $company->whatsapp_business_id
                ]),
                'direction' => 'incoming',
                'is_read' => false,
            ]);

            // Update contact last contacted
            $contact->update([
                'last_contacted_at' => now()
            ]);

            Log::info('WhatsApp message saved to tenant database', [
                'tenant' => $company->identifier,
                'contact_id' => $contact->id,
                'message_log_id' => $messageLog->id,
                'whatsapp_message_id' => $message['id'] ?? ''
            ]);

        }

        
    }

    /**
     * Handle WhatsApp template status update for specific tenant
     */
    private function processTemplateStatusUpdateForTenant(array $value, Company $company): void
    {
        // Switch to tenant database
        $this->messageService->switchToTenantDatabase($company);

        try {
            $this->processTemplateStatusUpdate($value, $company);
        } finally {
            $this->messageService->resetToMasterDatabase();
        }
    }

    /**
     * Handle WhatsApp template status update
     */
    private function processTemplateStatusUpdate(array $value, Company $company = null): void
    {
        $templateId = $value['message_template_id'] ?? null;
        $templateName = $value['message_template_name'] ?? null;
        $status = $value['event'] ?? null;
        $language = $value['message_template_language'] ?? null;
        $reason = $value['reason'] ?? null;

        Log::info('Processing WhatsApp template status update', [
            'tenant' => $company ? $company->identifier : 'unknown',
            'template_id' => $templateId,
            'template_name' => $templateName,
            'status' => $status,
            'language' => $language,
            'reason' => $reason
        ]);

        // Update template status in the database
        if ($templateId && $templateName && $status) {
            $template = \App\Models\Tenant\WhatsAppTemplate::where('template_id', $templateId)
                ->orWhere('name', $templateName)
                ->first();

            if ($template) {
                $template->status = $status;
                $template->rejection_reason = $reason;
                $template->save();

                Log::info('WhatsApp template status updated in database', [
                    'tenant' => $company ? $company->identifier : 'unknown',
                    'template_id' => $templateId,
                    'status' => $status,
                    'reason' => $reason
                ]);
            } else {
                Log::warning('WhatsApp template not found for status update', [
                    'tenant' => $company ? $company->identifier : 'unknown',
                    'template_id' => $templateId,
                    'template_name' => $templateName
                ]);
            }
        }
    }

    /**
     * Process message status updates (delivered, read, etc.)
     */
    private function processMessageStatus(array $status, Company $company = null): void
    {
        $messageId = $status['id'] ?? '';
        $statusType = $status['status'] ?? '';
        $recipientId = $status['recipient_id'] ?? '';

        Log::info('Processing WhatsApp message status', [
            'tenant' => $company ? $company->identifier : 'unknown',
            'message_id' => $messageId,
            'status' => $statusType,
            'recipient_id' => $recipientId
        ]);

        // Update message delivery status if needed
        if ($messageId) {
            $messageLog = \App\Models\Tenant\MessageLog::where('response->whatsapp_message_id', $messageId)->first();
            
            if ($messageLog) {
                $response = json_decode($messageLog->response, true) ?? [];
                $response['delivery_status'] = $statusType;
                $response['status_updated_at'] = now()->toISOString();
                
                $messageLog->update([
                    'response' => json_encode($response)
                ]);

                Log::info('Updated message status in database', [
                    'tenant' => $company ? $company->identifier : 'unknown',
                    'message_log_id' => $messageLog->id,
                    'status' => $statusType
                ]);
            }
        }
    }

    /**
     * Find tenant by WhatsApp business account ID
     */
    private function findTenantByBusinessAccountId(string $businessAccountId): ?Company
    {
        // Query master database to find company with this business account ID
        return Company::where('whatsapp_business_id', $businessAccountId)->first();
    }

    /**
     * Verify webhook signature from Meta
     */
    private function verifyWebhookSignature(Request $request): bool
    {
        $signature = $request->header('x-hub-signature-256');
        $appSecret = config('services.meta.app_secret'); // Use master app secret from config

        if (!$signature || !$appSecret) {
            Log::warning('Missing signature or app secret for webhook verification');
            return false;
        }

        $expectedSignature = 'sha256=' . hash_hmac('sha256', $request->getContent(), $appSecret);

        //echo $expectedSignature;exit;

        $isValid = hash_equals($expectedSignature, $signature);
        
        if (!$isValid) {
            Log::warning('Webhook signature mismatch', [
                'expected' => $expectedSignature,
                'received' => $signature
            ]);
        }

        return $isValid;
    }
}