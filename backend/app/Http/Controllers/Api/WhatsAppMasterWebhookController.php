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
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use App\Models\Tenant\MessageLog;
use OwenIt\Auditing\Models\Audit;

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
    // Get raw body (to preserve signature integrity)
    $rawBody = $request->getContent();
    $body = json_decode($rawBody, true) ?? $request->all();

    // Lightweight log — avoids "over 9 levels deep" errors
    Log::info('WhatsApp master webhook received', [
        'payload_size' => strlen($rawBody),
        'has_entry' => isset($body['entry']),
        'entry_count' => is_array($body['entry'] ?? null) ? count($body['entry']) : 0,
        'raw_keys' => array_keys($body ?? [])
    ]);

    // Verify Meta webhook signature
    if (!$this->verifyWebhookSignature($request)) {
        Log::warning('WhatsApp master webhook signature verification failed');
        return response()->json(['error' => 'Unauthorized'], 403);
    }

    try {
        // Process the webhook data
        if (isset($body['entry']) && is_array($body['entry'])) {
            foreach ($body['entry'] as $entryIndex => $entry) {
                Log::info('Processing webhook entry', [
                    'entry_index' => $entryIndex,
                    'entry_id' => $entry['id'] ?? 'unknown',
                    'has_changes' => isset($entry['changes']),
                    'changes_count' => is_array($entry['changes'] ?? null) ? count($entry['changes']) : 0
                ]);

                $this->processWebhookEntry($entry, $entryIndex);
            }
        } elseif (isset($body['field']) && $body['field'] === 'messages' && isset($body['value'])) {
            $this->processMessageChange($body['value']);
        } elseif (isset($body['field']) && $body['field'] === 'message_template_status_update' && isset($body['value'])) {
            $this->processTemplateStatusUpdate($body['value']);
        } else {
            Log::info('Webhook received with no processable data', [
                'body_keys' => array_keys($body ?? []),
                'field' => $body['field'] ?? 'not_set'
            ]);
        }

        // -----------------------------
        // ✅ Forward webhook to other URLs
        // -----------------------------
        $signature = $request->header('x-hub-signature-256');
        $forwardUrls = [
            'https://api.archescrm.com/api/whatsapp/webhook/master',
        ];

        foreach ($forwardUrls as $url) {
            try {
                Http::withHeaders([
                    'Content-Type' => 'application/json',
                    'X-Hub-Signature-256' => $signature,
                ])->withBody($rawBody, 'application/json') // ✅ must send raw JSON, not array
                  ->post($url);
            } catch (\Exception $e) {
                Log::error("Failed to forward webhook to {$url}: " . $e->getMessage());
            }
        }

        return response()->json(['status' => 'success'], 200);

    } catch (\Exception $e) {
        Log::error('Error processing WhatsApp master webhook', [
            'error' => $e->getMessage(),
            'line' => $e->getLine(),
            'file' => $e->getFile(),
            'payload_size' => strlen($rawBody),
        ]);

        return response()->json(['error' => 'Internal server error'], 500);
    }
}

    /**
     * Process individual webhook entry with enhanced error handling
     */
    private function processWebhookEntry(array $entry, int $entryIndex = 0): void
    {
        // Extract business account ID to find the correct tenant(s)
        $businessAccountId = $entry['id'] ?? null;
        
        if (!$businessAccountId) {
            Log::warning('No business account ID in webhook entry', [
                'entry_index' => $entryIndex,
                'entry_keys' => array_keys($entry)
            ]);
            return;
        }

        // ✅ Find ALL tenants using this business account ID (not just first())
        $companies = $this->findTenantByBusinessAccountId($businessAccountId);
        
        if ($companies->isEmpty()) {
            Log::warning('No tenants found for business account ID', [
                'business_account_id' => $businessAccountId,
                'entry_index' => $entryIndex
            ]);
            return;
        }

        // ✅ Log all found tenants
        Log::info('Found tenant(s) for webhook processing', [
            'business_account_id' => $businessAccountId,
            'tenant_count' => $companies->count(),
            'tenants' => $companies->pluck('identifier')->toArray(),
            'entry_index' => $entryIndex
        ]);

        if (!isset($entry['changes']) || !is_array($entry['changes'])) {
            Log::warning('No changes array in webhook entry', [
                'business_account_id' => $businessAccountId,
                'entry_keys' => array_keys($entry)
            ]);
            return;
        }

        // ✅ Process each change for ALL tenants that share this WhatsApp business ID
        foreach ($entry['changes'] as $changeIndex => $change) {
            try {
                Log::info('Processing change for multiple tenants', [
                    'tenant_count' => $companies->count(),
                    'change_index' => $changeIndex,
                    'field' => $change['field'] ?? 'unknown',
                    'has_value' => isset($change['value'])
                ]);

                // ✅ Process for each tenant
                foreach ($companies as $company) {
                    try {
                        Log::info('Processing change for tenant', [
                            'tenant' => $company->identifier,
                            'company_id' => $company->id,
                            'change_index' => $changeIndex,
                            'field' => $change['field'] ?? 'unknown'
                        ]);

                        if ($change['field'] === 'messages') {
                            $this->processMessageChangeForTenant($change['value'], $company, $changeIndex);
                        } elseif ($change['field'] === 'message_template_status_update') {
                            $this->processTemplateStatusUpdateForTenant($change['value'], $company);
                        } else {
                            Log::info('Unhandled webhook field type', [
                                'tenant' => $company->identifier,
                                'field' => $change['field'],
                                'change_index' => $changeIndex
                            ]);
                        }
                    } catch (\Exception $e) {
                        // Log error but continue processing for other tenants
                        Log::error('Error processing change for individual tenant', [
                            'tenant' => $company->identifier,
                            'company_id' => $company->id,
                            'change_index' => $changeIndex,
                            'field' => $change['field'] ?? 'unknown',
                            'error' => $e->getMessage()
                        ]);
                    }
                }
            } catch (\Exception $e) {
                Log::error('Error processing individual change', [
                    'business_account_id' => $businessAccountId,
                    'change_index' => $changeIndex,
                    'field' => $change['field'] ?? 'unknown',
                    'error' => $e->getMessage()
                ]);
            }
        }
    }

    /**
     * Process message changes from webhook for specific tenant with enhanced status processing
     */
    private function processMessageChangeForTenant(array $value, Company $company, int $changeIndex = 0): void
    {
        // Switch to tenant database
        $this->messageService->switchToTenantDatabase($company);

        try {
            Log::info('Processing message change for tenant', [
                'tenant' => $company->identifier,
                'change_index' => $changeIndex,
                'has_messages' => isset($value['messages']),
                'has_statuses' => isset($value['statuses']),
                'messages_count' => is_array($value['messages'] ?? null) ? count($value['messages']) : 0,
                'statuses_count' => is_array($value['statuses'] ?? null) ? count($value['statuses']) : 0
            ]);

            // Process incoming messages
            if (isset($value['messages']) && is_array($value['messages'])) {
                foreach ($value['messages'] as $messageIndex => $message) {
                    try {
                        $this->processIncomingMessage($message, $value, $company, $messageIndex);
                    } catch (\Exception $e) {
                        Log::error('Error processing individual incoming message', [
                            'tenant' => $company->identifier,
                            'message_index' => $messageIndex,
                            'message_id' => $message['id'] ?? 'unknown',
                            'error' => $e->getMessage()
                        ]);
                    }
                }
            }

            // ✅ Enhanced message status processing
            if (isset($value['statuses']) && is_array($value['statuses'])) {
                foreach ($value['statuses'] as $statusIndex => $status) {
                    try {
                        $this->processMessageStatusEnhanced($status, $company, $statusIndex);
                    } catch (\Exception $e) {
                        Log::error('Error processing individual message status', [
                            'tenant' => $company->identifier,
                            'status_index' => $statusIndex,
                            'status_id' => $status['id'] ?? 'unknown',
                            'error' => $e->getMessage()
                        ]);
                    }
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
     * ✅ Enhanced message status processing with detailed error extraction
     */
    private function processMessageStatusEnhanced(array $status, Company $company, int $statusIndex = 0): void
    {
        $messageId = $status['id'] ?? 'unknown';
        $statusType = $status['status'] ?? 'unknown';
        $recipientId = $status['recipient_id'] ?? 'unknown';
        $timestamp = $status['timestamp'] ?? 'unknown';

        // Base log data
        $logData = [
            'tenant' => $company->identifier,
            'status_index' => $statusIndex,
            'message_id' => $messageId,
            'status' => $statusType,
            'recipient_id' => $recipientId,
            'timestamp' => $timestamp
        ];

        // Handle different status types with detailed logging
        switch ($statusType) {
            case 'sent':
                Log::info('WhatsApp message sent', $logData);
                break;
                
            case 'delivered':
                Log::info('WhatsApp message delivered', $logData);
                break;
                
            case 'read':
                Log::info('WhatsApp message read', $logData);
                break;
                
            case 'failed':
                // ✅ Extract detailed error information
                $this->processFailedMessageStatus($status, $company, $logData);
                break;
                
            default:
                Log::info('WhatsApp message status update', array_merge($logData, [
                    'unknown_status' => true,
                    'full_status' => $status
                ]));
        }

        // Update message delivery status in database
        $this->updateMessageLogStatus($messageId, $statusType, $status, $company);
    }

    /**
     * ✅ Process failed message status with detailed error extraction
     */
    private function processFailedMessageStatus(array $status, Company $company, array $baseLogData): void
    {
        $errorDetails = [];
        
        // Extract error information from various possible locations
        if (isset($status['errors']) && is_array($status['errors'])) {
            foreach ($status['errors'] as $errorIndex => $error) {
                $errorInfo = [
                    'error_index' => $errorIndex,
                    'code' => $error['code'] ?? 'unknown',
                    'title' => $error['title'] ?? 'unknown',
                    'message' => $error['message'] ?? 'unknown',
                    'error_subcode' => $error['error_subcode'] ?? null,
                    'error_user_title' => $error['error_user_title'] ?? null,
                    'error_user_msg' => $error['error_user_msg'] ?? null,
                    'fbtrace_id' => $error['fbtrace_id'] ?? null,
                    'details' => $error['error_data'] ?? $error['details'] ?? null,
                    'href' => $error['href'] ?? null
                ];
                
                $errorDetails[] = $errorInfo;
                
                // Log each error separately for maximum visibility
                Log::error('WhatsApp delivery error detail', array_merge($baseLogData, [
                    'error_detail' => $errorInfo,
                    'error_classification' => $this->classifyWhatsAppError($errorInfo['code'])
                ]));

                // Log specific error patterns
                $this->logSpecificErrorPatterns($errorInfo, $baseLogData);
            }
        } else {
            Log::warning('Failed message status but no errors array found', array_merge($baseLogData, [
                'status_keys' => array_keys($status),
                'full_status' => $status
            ]));
        }
        
        // Main failure log
        Log::error('WhatsApp message failed - Summary', array_merge($baseLogData, [
            'error_count' => count($errorDetails),
            'errors_summary' => array_map(function($error) {
                return [
                    'code' => $error['code'],
                    'title' => $error['title'],
                    'message' => $error['message']
                ];
            }, $errorDetails),
            'full_status' => $status
        ]));
    }

    /**
     * ✅ Classify WhatsApp error codes for better understanding
     */
    private function classifyWhatsAppError(string $errorCode): string
    {
        $errorClassifications = [
            '130429' => 'Rate limit exceeded',
            '131047' => 'Re-engagement message outside 24h window',
            '131045' => 'Unsupported message type',
            '131026' => 'Message undeliverable',
            '130472' => 'User phone number is part of an experiment',
            '131052' => 'Media download/validation error', // ✅ Added
            '132000' => 'Parameter format error',
            '132001' => 'Template parameter format error',
            '132005' => 'Template not found',
            '132012' => 'Template parameter format mismatch',
            '132015' => 'Template paused',
            '132016' => 'Template deleted',
            '133016' => 'Message template quality too low',
            '135000' => 'Generic user error',
            '131031' => 'Unsupported message',
            '131030' => 'Message failed to send',
            '131021' => 'Recipient not found',
            '131008' => 'Message expired',
            '131000' => 'Something went wrong',
        ];

        return $errorClassifications[$errorCode] ?? 'Unknown error classification';
    }

    /**
     * ✅ Get user-friendly error message for display
     */
    private function getUserFriendlyErrorMessage(string $errorCode, string $originalMessage = ''): string
    {
        $userFriendlyMessages = [
            '130429' => 'Message sending rate limit exceeded. Please try again later.',
            '131047' => 'This message was not delivered to maintain healthy ecosystem engagement.',
            '131045' => 'The message format is not supported.',
            '131026' => 'Message could not be delivered to this number.',
            '130472' => 'This phone number is currently unavailable for messaging.',
            '131052' => 'The media file could not be validated or downloaded by WhatsApp. Please check the file format and try uploading again.', // ✅ Added
            '132000' => 'Message format error. Please check the message content.',
            '132001' => 'Template message format error. Please verify the template parameters.',
            '132005' => 'The message template was not found or is no longer available.',
            '132012' => 'Template parameters do not match the expected format.',
            '132015' => 'The message template is currently paused.',
            '132016' => 'The message template has been deleted.',
            '133016' => 'Message template quality is too low and cannot be sent.',
            '135000' => 'Unable to send message due to user restrictions.',
            '131031' => 'This message type is not supported.',
            '131030' => 'Message failed to send due to technical issues.',
            '131021' => 'The recipient phone number was not found.',
            '131008' => 'Message expired before it could be delivered.',
            '131000' => 'Something went wrong while sending the message.',
        ];

        return $userFriendlyMessages[$errorCode] ?? ($originalMessage ?: 'Message delivery failed due to an unknown error.');
    }

    /**
     * ✅ Log specific error patterns for common issues
     */
    private function logSpecificErrorPatterns(array $errorInfo, array $baseLogData): void
    {
        $errorCode = $errorInfo['code'];
        $errorMessage = $errorInfo['message'];

        // ✅ Media validation/download errors (for OUTGOING messages with media)
        if ($errorCode === '131052') {
            Log::error('Media validation/download error detected', array_merge($baseLogData, [
                'error_type' => 'media_validation_error',
                'error_code' => $errorCode,
                'error_message' => $errorMessage,
                'error_details' => $errorInfo['details'] ?? null,
                'possible_causes' => [
                    'Uploaded media file is corrupted or invalid',
                    'Media file format not supported by WhatsApp',
                    'Media upload handle expired',
                    'Media file size exceeds WhatsApp limits',
                    'Media file was not properly uploaded to Facebook servers'
                ],
                'recommended_actions' => [
                    'Verify media file is in correct format (JPEG, PNG, MP4, PDF, etc.)',
                    'Check media file size is within WhatsApp limits',
                    'Re-upload the media file and get a new upload handle',
                    'Ensure media upload completed successfully before sending',
                    'Check file is not corrupted'
                ]
            ]));
        }

        // Template-related errors
        if (in_array($errorCode, ['132012', '132001', '132000'])) {
            Log::error('Template format error detected', array_merge($baseLogData, [
                'error_type' => 'template_format_error',
                'error_code' => $errorCode,
                'error_message' => $errorMessage,
                'possible_causes' => [
                    'Parameter count mismatch',
                    'Parameter type mismatch (e.g., expected LOCATION, got TEXT)',
                    'Invalid coordinate values',
                    'Missing required template parameters'
                ],
                'recommended_actions' => [
                    'Verify template parameters match template definition',
                    'Check coordinate values for location templates',
                    'Ensure template is approved and active'
                ]
            ]));
        }

        // Rate limiting errors
        if ($errorCode === '130429') {
            Log::error('Rate limit error detected', array_merge($baseLogData, [
                'error_type' => 'rate_limit_error',
                'recommended_actions' => [
                    'Implement exponential backoff',
                    'Reduce message sending frequency',
                    'Check rate limits for your tier'
                ]
            ]));
        }

        // Template quality/approval errors
        if (in_array($errorCode, ['133016', '132015', '132016'])) {
            Log::error('Template quality/approval error detected', array_merge($baseLogData, [
                'error_type' => 'template_approval_error',
                'error_code' => $errorCode,
                'recommended_actions' => [
                    'Check template approval status',
                    'Review template content for policy violations',
                    'Re-submit template for approval if needed'
                ]
            ]));
        }

        // Re-engagement errors (ecosystem engagement)
        if ($errorCode === '131047') {
            Log::error('Re-engagement policy violation detected', array_merge($baseLogData, [
                'error_type' => 're_engagement_error',
                'error_code' => $errorCode,
                'error_message' => $errorMessage,
                'recommended_actions' => [
                    'Wait for user to initiate conversation',
                    'Send only approved template messages',
                    'Ensure user has opted in to receive messages',
                    'Use session messages within 24-hour window only'
                ]
            ]));
        }
    }

    private function updateMessageLogStatus(string $messageId, string $statusType, array $fullStatus, Company $company): void
    {
        try {
            if ($messageId === 'unknown') {
                return;
            }

            // ✅ Try multiple ways to find the message log
            $messageLog = null;
            
            // Method 1: Search by WhatsApp message ID in response JSON (for outgoing messages)
            $messageLog = \App\Models\Tenant\MessageLog::whereRaw(
                "JSON_EXTRACT(response, '$.messages[0].id') = ?", 
                [$messageId]
            )->first();
            
            // Method 2: If not found, try searching in whatsapp_message_id field
            if (!$messageLog) {
                $messageLog = \App\Models\Tenant\MessageLog::whereRaw(
                    "JSON_EXTRACT(response, '$.whatsapp_message_id') = ?", 
                    [$messageId]
                )->first();
            }
            
            // Method 3: Search by LIKE pattern (less precise but more forgiving)
            if (!$messageLog) {
                $messageLog = \App\Models\Tenant\MessageLog::where('response', 'LIKE', "%{$messageId}%")->first();
            }
            
            // ✅ Method 4: Search in the 'to' field directly (for template messages)
            if (!$messageLog) {
                $recipientId = $fullStatus['recipient_id'] ?? '';
                $cleanRecipient = preg_replace('/[^0-9]/', '', $recipientId);
                
                $messageLog = \App\Models\Tenant\MessageLog::where(function($query) use ($cleanRecipient, $recipientId) {
                        $query->where('to', 'LIKE', "%{$cleanRecipient}%")
                            ->orWhere('to', $cleanRecipient)
                            ->orWhere('to', $recipientId);
                    })
                    ->where('direction', 'outgoing')
                    ->where('type', \App\Models\Tenant\MessageLog::TYPE_WHATSAPP)
                    ->where('created_at', '>=', now()->subMinutes(30))
                    ->whereNull('deleted_at') // ✅ Only active messages
                    ->orderBy('created_at', 'desc')
                    ->first();
            }
            
            // ✅ Method 5: If still not found, create a placeholder entry for failed messages
            if (!$messageLog && $statusType === 'failed') {
                Log::warning('Creating placeholder message log for failed message', [
                    'tenant' => $company->identifier,
                    'message_id' => $messageId,
                    'recipient_id' => $fullStatus['recipient_id'] ?? 'unknown'
                ]);
                
                $recipientId = $fullStatus['recipient_id'] ?? '';
                $contact = Contact::where('phone_no', $recipientId)
                    ->orWhere('phone_no', 'LIKE', "%{$recipientId}%")
                    ->first();
                
                if ($contact) {
                    $mainError = $fullStatus['errors'][0] ?? [];
                    $errorCode = $mainError['code'] ?? 'unknown';
                    $errorMessage = $mainError['message'] ?? 'Message delivery failed';
                    $userFriendlyMessage = $this->getUserFriendlyErrorMessage($errorCode, $errorMessage);
                    
                    MessageLog::disableAuditing();
                    $messageLog = $contact->messageLogs()->create([
                        'type' => \App\Models\Tenant\MessageLog::TYPE_WHATSAPP,
                        'to' => $contact->phone_no,
                        'message' => "❌ Delivery Failed: " . $userFriendlyMessage,
                        'status' => false,
                        'response' => json_encode([
                            'whatsapp_message_id' => $messageId,
                            'delivery_status' => 'failed',
                            'status_updated_at' => now()->toISOString(),
                            'failure_details' => $fullStatus['errors'] ?? [],
                            'failure_timestamp' => $fullStatus['timestamp'] ?? now()->timestamp,
                            'created_from_webhook' => true,
                            'recipient_id' => $recipientId
                        ]),
                        'direction' => 'incoming',
                        'is_read' => true,
                    ]);
                    MessageLog::enableAuditing();

                    $user = $contact->agent;
                    Audit::create([
                        'user_id' => $user->id,
                        'user_type' => get_class($user),
                        'auditable_id' => $messageLog->id,
                        'auditable_type' => get_class($messageLog),
                        'event' => "updated",
                        'old_values' => null,
                        'new_values'    => [
                            'type'      => $messageLog->type,
                            'to'        => $messageLog->to,
                            'message'   => $messageLog->message,
                            'direction' => $messageLog->direction,
                        ],
                        'url' => request()->fullUrl(),
                        'ip_address' => request()->ip(),
                        'user_agent' => request()->userAgent(),
                        'tags' => null,
                        "contact_id" => $contact->id
                    ]);

                    // Create notification for placeholder failed delivery
                    /*try {
                        $agent = $contact->agent ?? null;
                        $contactName = trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? ''));
                        if ($contactName === '') {
                            $contactName = $contact->phone_no;
                        }

                        $title = "WhatsApp delivery failed for {$contactName}";
                        $descParts = [
                            "To: " . ($contact->phone_no ?? '—'),
                            "Error: " . ($userFriendlyMessage ?? 'Delivery failed')
                        ];

                        \App\Models\Tenant\Notification::create([
                            'title' => $title,
                            'description' => implode(' | ', $descParts),
                            'related_model' => 'MessageLog',
                            'related_model_id' => $messageLog->id,
                            'type' => 'in_app',
                            'created_by_user_id' => null,
                            'assigned_to_user_id' => $agent?->id ?? null,
                            'is_read' => false,
                            'is_email_sent' => false,
                            'is_active' => true,
                        ]);
                    } catch (\Exception $e) {
                        Log::error('Failed to create notification for failed WhatsApp delivery placeholder', [
                            'error' => $e->getMessage(),
                            'message_log_id' => $messageLog->id ?? null,
                            'contact_id' => $contact->id
                        ]);
                    }*/
                    
                    Log::info('Created placeholder message log for failed delivery', [
                        'tenant' => $company->identifier,
                        'message_log_id' => $messageLog->id,
                        'message_id' => $messageId,
                        'contact_id' => $contact->id,
                        'error_code' => $errorCode
                    ]);
                }
            }
            
            if ($messageLog) {
                $response = json_decode($messageLog->response, true) ?? [];
                $response['delivery_status'] = $statusType;
                $response['status_updated_at'] = now()->toISOString();
                $response['whatsapp_message_id'] = $messageId; // Store for future reference
                
                // ✅ Handle failed messages with user-friendly error messages
                if ($statusType === 'failed' && isset($fullStatus['errors'])) {
                    $response['failure_details'] = $fullStatus['errors'];
                    $response['failure_timestamp'] = $fullStatus['timestamp'] ?? now()->timestamp;
                    
                    // Extract the main error for user-friendly display
                    $mainError = $fullStatus['errors'][0] ?? [];
                    $errorCode = $mainError['code'] ?? 'unknown';
                    $originalErrorMessage = $mainError['message'] ?? '';
                    
                    // Get user-friendly error message
                    $userFriendlyMessage = $this->getUserFriendlyErrorMessage($errorCode, $originalErrorMessage);
                    
                    // ✅ Check if message already has error text to avoid duplication
                    $currentMessage = $messageLog->message;
                    if (strpos($currentMessage, '❌ Delivery Failed:') === false) {
                        // Only append if not already present
                        $updatedMessage = $currentMessage . "\n\n❌ Delivery Failed: " . $userFriendlyMessage;
                    } else {
                        // Replace existing error message
                        $updatedMessage = preg_replace(
                            '/\n\n❌ Delivery Failed:.*$/s',
                            "\n\n❌ Delivery Failed: " . $userFriendlyMessage,
                            $currentMessage
                        );
                    }
                    
                    // Update both status and message content
                    $messageLog->update([
                        'status' => false, // Mark as failed
                        'message' => $updatedMessage, // Update message with error
                        'response' => json_encode($response)
                    ]);
                    
                    Log::info('Message marked as failed with user-friendly error', [
                        'tenant' => $company->identifier,
                        'message_log_id' => $messageLog->id,
                        'message_id' => $messageId,
                        'error_code' => $errorCode,
                        'user_friendly_message' => $userFriendlyMessage,
                        'original_message' => $currentMessage
                    ]);
                } else {
                    // For successful status updates
                    $messageLog->update([
                        'status' => true,
                        'response' => json_encode($response)
                    ]);
                }

                Log::info('Updated message status in database', [
                    'tenant' => $company->identifier,
                    'message_log_id' => $messageLog->id,
                    'message_id' => $messageId,
                    'status' => $statusType,
                    'has_error_details' => isset($response['failure_details']),
                    'found_by_method' => $this->getFoundByMethod($messageLog, $messageId)
                ]);
            } else {
                Log::warning('Message log not found for status update (even after all attempts)', [
                    'tenant' => $company->identifier,
                    'message_id' => $messageId,
                    'status' => $statusType,
                    'recipient_id' => $fullStatus['recipient_id'] ?? 'unknown',
                    'search_attempts' => [
                        'json_extract_messages_id' => 'tried',
                        'json_extract_whatsapp_message_id' => 'tried',
                        'like_pattern' => 'tried',
                        'recent_recipient_match' => 'tried',
                        'placeholder_creation' => ($statusType === 'failed' ? 'tried' : 'skipped')
                    ]
                ]);
            }
        } catch (\Exception $e) {
            Log::error('Error updating message log status', [
                'tenant' => $company->identifier,
                'message_id' => $messageId,
                'status' => $statusType,
                'error' => $e->getMessage(),
                'line' => $e->getLine()
            ]);
        }
    }

    

    /**
     * ✅ Helper method to determine how the message log was found (enhanced)
     */
    private function getFoundByMethod(\App\Models\Tenant\MessageLog $messageLog, string $messageId): string
    {
        $response = json_decode($messageLog->response, true) ?? [];
        
        if (isset($response['messages'][0]['id']) && $response['messages'][0]['id'] === $messageId) {
            return 'json_extract_messages_id';
        }
        
        if (isset($response['whatsapp_message_id']) && $response['whatsapp_message_id'] === $messageId) {
            return 'json_extract_whatsapp_message_id';
        }
        
        if (strpos($messageLog->response, $messageId) !== false) {
            return 'like_pattern';
        }
        
        return 'recent_recipient_match';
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

        // ✅ Find ALL tenants with this business account ID (not just first one)
        $companies = $this->findTenantByBusinessAccountId($businessAccountId);
        
        if ($companies->isEmpty()) {
            Log::warning('No tenants found for business account ID in legacy processMessageChange', [
                'business_account_id' => $businessAccountId
            ]);
            return;
        }

        // ✅ Process for ALL tenants
        foreach ($companies as $company) {
            try {
                Log::info('Processing message change for tenant (legacy path)', [
                    'tenant' => $company->identifier,
                    'business_account_id' => $businessAccountId
                ]);
                
                $this->processMessageChangeForTenant($value, $company);
            } catch (\Exception $e) {
                Log::error('Error processing message change for individual tenant (legacy path)', [
                    'tenant' => $company->identifier,
                    'business_account_id' => $businessAccountId,
                    'error' => $e->getMessage()
                ]);
            }
        }
    }

    /**
     * Process incoming WhatsApp message for specific tenant
     */
    private function processIncomingMessage(array $message, array $value, Company $company, int $messageIndex = 0): void
    {
        $phoneNumber = $message['from'] ?? '';
        $messageText = '';
        $messageType = $message['type'] ?? 'unknown';
        $attachments = [];
        $isMediaDownloadFailed = false;

        // Extract message content and attachments based on type
        switch ($messageType) {
            case 'text':
                $messageText = $message['text']['body'] ?? '';
                break;
            case 'image':
                $attachments = $this->processWhatsAppMedia($message['image'], 'image', $company);
                if (!empty($attachments) && ($attachments[0]['download_failed'] ?? false)) {
                    $isMediaDownloadFailed = true;
                    $messageText = $attachments[0]['content'];
                } else {
                    $messageText = $message['image']['caption'] ?? '[Image]';
                }
                break;
            case 'video':
                $attachments = $this->processWhatsAppMedia($message['video'], 'video', $company);
                if (!empty($attachments) && ($attachments[0]['download_failed'] ?? false)) {
                    $isMediaDownloadFailed = true;
                    $messageText = $attachments[0]['content'];
                } else {
                    $messageText = $message['video']['caption'] ?? '[Video]';
                }
                break;
            case 'audio':
                $attachments = $this->processWhatsAppMedia($message['audio'], 'audio', $company);
                if (!empty($attachments) && ($attachments[0]['download_failed'] ?? false)) {
                    $isMediaDownloadFailed = true;
                    $messageText = $attachments[0]['content'];
                } else {
                    $messageText = '[Audio message]';
                }
                break;
            case 'document':
                $attachments = $this->processWhatsAppMedia($message['document'], 'document', $company);
                if (!empty($attachments) && ($attachments[0]['download_failed'] ?? false)) {
                    $isMediaDownloadFailed = true;
                    $messageText = $attachments[0]['content'];
                } else {
                    $messageText = $message['document']['caption'] ?? '[Document]';
                }
                break;
            case 'sticker':
                $attachments = $this->processWhatsAppMedia($message['sticker'], 'sticker', $company);
                if (!empty($attachments) && ($attachments[0]['download_failed'] ?? false)) {
                    $isMediaDownloadFailed = true;
                    $messageText = $attachments[0]['content'];
                } else {
                    $messageText = '[Sticker]';
                }
                break;
            default:
                $messageText = '[Unsupported message type: ' . $messageType . ']';
        }

        Log::info('Processing incoming WhatsApp message for tenant', [
            'tenant' => $company->identifier,
            'message_index' => $messageIndex,
            'from' => $phoneNumber,
            'type' => $messageType,
            'text' => substr($messageText, 0, 100) . (strlen($messageText) > 100 ? '...' : ''),
            'message_id' => $message['id'] ?? 'unknown',
            'has_attachments' => !empty($attachments),
            'media_download_failed' => $isMediaDownloadFailed
        ]);

        // Find contact in tenant database
        $contact = Contact::where('phone_no', $phoneNumber)->first();

        if (!$contact) {
            Log::info('No Contact Found for WhatsApp message', [
                'tenant' => $company->identifier,
                'phone' => $phoneNumber,
                'message_index' => $messageIndex
            ]);
        } else {
            MessageLog::disableAuditing();
            // Create message log entry
            $messageLog = $contact->messageLogs()->create([
                'type' => \App\Models\Tenant\MessageLog::TYPE_WHATSAPP,
                'to' => $contact->phone_no,
                'message' => $messageText,
                'status' => !$isMediaDownloadFailed,
                'response' => json_encode([
                    'whatsapp_message_id' => $message['id'] ?? '',
                    'from' => $phoneNumber,
                    'type' => $messageType,
                    'timestamp' => $message['timestamp'] ?? now()->timestamp,
                    'processed_at' => now()->toISOString(),
                    'processed_by' => 'webhook',
                    'business_account_id' => $company->whatsapp_business_id,
                    'media_download_failed' => $isMediaDownloadFailed,
                    'attachments' => array_map(function($att) {
                        return [
                            'type' => $att['type'] ?? 'unknown',
                            'mime_type' => $att['mime_type'] ?? 'unknown',
                            'filename' => $att['original_filename'] ?? $att['stored_filename'] ?? 'unknown_file',
                            'size' => $att['size'] ?? 0,
                            'media_id' => $att['media_id'] ?? null,
                            'download_failed' => $att['download_failed'] ?? false,
                            'error_reason' => $att['error_reason'] ?? null
                        ];
                    }, $attachments)
                ]),
                'direction' => 'incoming',
                'is_read' => false,
            ]);
            MessageLog::enableAuditing();

            $user = $contact->agent;
            Audit::create([
                'user_id' => $user->id,
                'user_type' => get_class($user),
                'auditable_id' => $messageLog->id,
                'auditable_type' => get_class($messageLog),
                'event' => "created",
                'old_values' => null,
                'new_values' => [
                    'type' => $messageLog->type,
                    'to' => $messageLog->to,
                    'message' => $messageLog->message,
                    'direction' => $messageLog->direction,
                ],
                'url' => request()->fullUrl(),
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
                'tags' => null,
                "contact_id" => $contact->id
            ]);

            // Store attachments ONLY if download was successful
            if (!empty($attachments) && !$isMediaDownloadFailed) {
                $this->storeWhatsAppAttachments($messageLog, $attachments);
            }

            // Create in-app notification for agent about incoming WhatsApp message
            try {
                $agent = $contact->agent ?? null;
                $contactName = trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? ''));
                if ($contactName === '') {
                    $contactName = $contact->phone_no;
                }

                $preview = \Illuminate\Support\Str::limit($messageText ?? '', 80);
                $attachmentsCount = $messageLog->getMedia('attachments')->count() ?? 0;

                // Title remains unchanged (contact name is used in frontend directly)
                $title = "WhatsApp received from {$contactName}";
                
                // Description: show message preview or attachment info only
                if (!empty($preview)) {
                    $description = $preview;
                } elseif ($attachmentsCount > 0) {
                    $description = "📎 {$attachmentsCount} attachment" . ($attachmentsCount > 1 ? 's' : '');
                } else {
                    $description = "New message received";
                }

                \App\Models\Tenant\Notification::create([
                    'title' => $title,
                    'description' => $description,
                    'related_model' => 'MessageLog',
                    'related_model_id' => $messageLog->id,
                    'type' => 'in_app',
                    'created_by_user_id' => null,
                    'assigned_to_user_id' => $agent?->id ?? null,
                    'is_read' => false,
                    'is_email_sent' => false,
                    'is_active' => true,
                ]);
            } catch (\Exception $e) {
                Log::error('Failed to create notification for incoming WhatsApp message', [
                    'error' => $e->getMessage(),
                    'message_log_id' => $messageLog->id ?? null,
                    'contact_id' => $contact->id
                ]);
            }

            // Update contact last contacted
            $contact->update([
                'last_contacted_at' => now()
            ]);

            Log::info('WhatsApp message saved to tenant database', [
                'tenant' => $company->identifier,
                'contact_id' => $contact->id,
                'message_log_id' => $messageLog->id,
                'whatsapp_message_id' => $message['id'] ?? '',
                'attachment_count' => count($attachments),
                'media_download_failed' => $isMediaDownloadFailed,
                'message_preview' => substr($messageText, 0, 100)
            ]);
        }
    }

    /**
     * Process WhatsApp media attachment
     */
    private function processWhatsAppMedia(array $mediaData, string $mediaType, Company $company): array
    {
        try {
            $mediaId = $mediaData['id'] ?? null;
            $mimeType = $mediaData['mime_type'] ?? null;
            $sha256 = $mediaData['sha256'] ?? null;
            $filename = $mediaData['filename'] ?? null;

            if (!$mediaId) {
                Log::warning('No media ID found in WhatsApp media data', [
                    'media_type' => $mediaType,
                    'media_data' => $mediaData
                ]);
                return [];
            }

            // Get access token for this tenant
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            if (!$accessToken) {
                Log::error('No WhatsApp access token found for tenant', [
                    'tenant' => $company->identifier,
                    'media_id' => $mediaId
                ]);
                return [];
            }

            Log::info('Processing WhatsApp media attachment', [
                'tenant' => $company->identifier,
                'media_id' => $mediaId,
                'media_type' => $mediaType,
                'mime_type' => $mimeType,
                'filename' => $filename
            ]);

            // ✅ Download media from WhatsApp API
            $mediaContent = $this->downloadWhatsAppMedia($mediaId, $accessToken);
            
            // ✅ Handle download failure (forwarded/expired/restricted media)
            if (!$mediaContent) {
                Log::warning('WhatsApp media could not be downloaded (possibly forwarded or restricted)', [
                    'media_id' => $mediaId,
                    'tenant' => $company->identifier,
                    'media_type' => $mediaType,
                    'reason' => 'Media may be forwarded, expired, or restricted by WhatsApp'
                ]);
                
                // ✅ Return placeholder data instead of empty array
                return [[
                    'media_id' => $mediaId,
                    'type' => $mediaType,
                    'original_filename' => $filename ?? ($mediaType . '_unavailable.txt'),
                    'stored_filename' => $mediaType . '_' . $mediaId . '_unavailable.txt',
                    'mime_type' => 'text/plain',
                    'size' => 0,
                    'sha256' => $sha256,
                    'content' => "⚠️ This {$mediaType} message could not be downloaded.\n\nPossible reasons:\n- The message was forwarded\n- The media has expired\n- WhatsApp privacy restrictions\n\nPlease ask the sender to resend the original media.",
                    'download_failed' => true,
                    'error_reason' => 'forwarded_or_restricted'
                ]];
            }

            // Generate filename if not provided
            if (!$filename) {
                $extension = $this->getExtensionFromMimeType($mimeType);
                $filename = $mediaType . '_' . $mediaId . '.' . $extension;
            }

            // Generate unique filename to avoid conflicts
            $uniqueFilename = pathinfo($filename, PATHINFO_FILENAME) . '_' . uniqid() . '.' . pathinfo($filename, PATHINFO_EXTENSION);

            Log::info('WhatsApp media processed successfully', [
                'tenant' => $company->identifier,
                'media_id' => $mediaId,
                'original_filename' => $filename,
                'unique_filename' => $uniqueFilename,
                'size' => strlen($mediaContent),
                'mime_type' => $mimeType
            ]);

            return [[
                'media_id' => $mediaId,
                'type' => $mediaType,
                'original_filename' => $filename,
                'stored_filename' => $uniqueFilename,
                'mime_type' => $mimeType,
                'size' => strlen($mediaContent),
                'sha256' => $sha256,
                'content' => $mediaContent,
                'download_failed' => false
            ]];

        } catch (\Exception $e) {
            Log::error('Error processing WhatsApp media', [
                'tenant' => $company->identifier,
                'media_type' => $mediaType,
                'media_data' => $mediaData,
                'error' => $e->getMessage()
            ]);
            
            // ✅ Return placeholder for exception cases too
            return [[
                'media_id' => $mediaData['id'] ?? 'unknown',
                'type' => $mediaType,
                'original_filename' => $mediaType . '_error.txt',
                'stored_filename' => $mediaType . '_error_' . uniqid() . '.txt',
                'mime_type' => 'text/plain',
                'size' => 0,
                'sha256' => null,
                'content' => "⚠️ An error occurred while processing this {$mediaType} message.\n\nError: {$e->getMessage()}\n\nPlease contact support if this issue persists.",
                'download_failed' => true,
                'error_reason' => 'exception',
                'error_message' => $e->getMessage()
            ]];
        }
    }

    /**
     * Download media content from WhatsApp API
     */
    private function downloadWhatsAppMedia(string $mediaId, string $accessToken): ?string
    {
        try {
            // Step 1: Get media URL
            $mediaUrlResponse = Http::withToken($accessToken)
                ->get("https://graph.facebook.com/v23.0/{$mediaId}");

            if (!$mediaUrlResponse->successful()) {
                Log::error('Failed to get WhatsApp media URL', [
                    'media_id' => $mediaId,
                    'status' => $mediaUrlResponse->status(),
                    'response' => $mediaUrlResponse->json()
                ]);
                return null;
            }

            $mediaUrlData = $mediaUrlResponse->json();
            $mediaUrl = $mediaUrlData['url'] ?? null;

            if (!$mediaUrl) {
                Log::error('No URL found in WhatsApp media response', [
                    'media_id' => $mediaId,
                    'response' => $mediaUrlData
                ]);
                return null;
            }

            Log::info('Got WhatsApp media URL', [
                'media_id' => $mediaId,
                'media_url' => $mediaUrl
            ]);

            // Step 2: Download media content
            $mediaContentResponse = Http::withToken($accessToken)
                ->get($mediaUrl);

            if (!$mediaContentResponse->successful()) {
                Log::error('Failed to download WhatsApp media content', [
                    'media_id' => $mediaId,
                    'media_url' => $mediaUrl,
                    'status' => $mediaContentResponse->status()
                ]);
                return null;
            }

            $mediaContent = $mediaContentResponse->body();

            Log::info('Successfully downloaded WhatsApp media', [
                'media_id' => $mediaId,
                'size' => strlen($mediaContent)
            ]);

            return $mediaContent;

        } catch (\Exception $e) {
            Log::error('Error downloading WhatsApp media', [
                'media_id' => $mediaId,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Store WhatsApp attachments using addMedia
     */
    private function storeWhatsAppAttachments(\App\Models\Tenant\MessageLog $messageLog, array $attachments): void
    {
        try {
            Log::info('Starting to store WhatsApp attachments', [
                'message_log_id' => $messageLog->id,
                'attachment_count' => count($attachments)
            ]);

            foreach ($attachments as $index => $attachment) {
                Log::info('Processing WhatsApp attachment for storage', [
                    'message_log_id' => $messageLog->id,
                    'attachment_index' => $index,
                    'filename' => $attachment['original_filename'],
                    'media_id' => $attachment['media_id']
                ]);

                // Create temporary file from media content
                $tempFilePath = $this->createTempFileFromWhatsAppData($attachment);
                
                if ($tempFilePath) {
                    // Use addMedia to store the attachment
                    $messageLog->addMedia($tempFilePath)
                        ->usingName(pathinfo($attachment['original_filename'], PATHINFO_FILENAME))
                        ->usingFileName($attachment['stored_filename'])
                        ->withCustomProperties([
                            'whatsapp_media_id' => $attachment['media_id'],
                            'original_filename' => $attachment['original_filename'],
                            'whatsapp_message_id' => $messageLog->response ? json_decode($messageLog->response, true)['whatsapp_message_id'] ?? null : null,
                            'sha256' => $attachment['sha256'] ?? null,
                            'media_type' => $attachment['type']
                        ])
                        ->toMediaCollection('attachments');

                    // Clean up temp file
                    if (file_exists($tempFilePath)) {
                        unlink($tempFilePath);
                    }

                    Log::info('WhatsApp attachment stored successfully', [
                        'message_log_id' => $messageLog->id,
                        'filename' => $attachment['original_filename'],
                        'media_id' => $attachment['media_id'],
                        'size' => $attachment['size']
                    ]);
                } else {
                    Log::error('Failed to create temp file for WhatsApp attachment', [
                        'message_log_id' => $messageLog->id,
                        'filename' => $attachment['original_filename'],
                        'media_id' => $attachment['media_id']
                    ]);
                }
            }

            Log::info('All WhatsApp attachments stored successfully', [
                'message_log_id' => $messageLog->id,
                'attachment_count' => count($attachments)
            ]);

        } catch (\Exception $e) {
            Log::error('Error storing WhatsApp attachments', [
                'message_log_id' => $messageLog->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Create temporary file from WhatsApp media content
     */
    private function createTempFileFromWhatsAppData(array $attachment): ?string
    {
        try {
            if (!isset($attachment['content'])) {
                Log::error('No content in WhatsApp attachment array', [
                    'filename' => $attachment['original_filename'],
                    'available_keys' => array_keys($attachment)
                ]);
                return null;
            }

            // Create temporary file
            $tempDir = sys_get_temp_dir();
            $tempFilePath = $tempDir . '/' . uniqid('whatsapp_media_') . '_' . $attachment['stored_filename'];
            
            if (file_put_contents($tempFilePath, $attachment['content']) === false) {
                Log::error('Failed to create temporary file for WhatsApp media', [
                    'temp_path' => $tempFilePath,
                    'filename' => $attachment['original_filename']
                ]);
                return null;
            }

            Log::info('Created temporary file for WhatsApp media', [
                'temp_path' => $tempFilePath,
                'filename' => $attachment['original_filename'],
                'size' => strlen($attachment['content'])
            ]);

            return $tempFilePath;

        } catch (\Exception $e) {
            Log::error('Error creating temporary file from WhatsApp data', [
                'filename' => $attachment['original_filename'] ?? 'unknown',
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Get file extension from MIME type
     */
    private function getExtensionFromMimeType(?string $mimeType): string
    {
        $extensions = [
            'image/jpeg' => 'jpg',
            'image/jpg' => 'jpg',
            'image/png' => 'png',
            'image/gif' => 'gif',
            'image/webp' => 'webp',
            'video/mp4' => 'mp4',
            'video/avi' => 'avi',
            'video/mov' => 'mov',
            'video/quicktime' => 'mov',
            'audio/mp3' => 'mp3',
            'audio/mpeg' => 'mp3',
            'audio/wav' => 'wav',
            'audio/ogg' => 'ogg',
            'audio/aac' => 'aac',
            'application/pdf' => 'pdf',
            'application/msword' => 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
            'application/vnd.ms-excel' => 'xls',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx',
            'text/plain' => 'txt',
            'text/csv' => 'csv'
        ];

        return $extensions[$mimeType] ?? 'bin';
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
     * Process message status updates (delivered, read, etc.) - Legacy method
     */
    private function processMessageStatus(array $status, Company $company = null): void
    {
        // This method is kept for backward compatibility
        // The new enhanced method is processMessageStatusEnhanced
        $this->processMessageStatusEnhanced($status, $company);
    }

    /**
     * Find tenant by WhatsApp business account ID
     */
    private function findTenantByBusinessAccountId(string $businessAccountId)
    {
        // Query master database to find ALL companies with this business account ID
        $companies = Company::where('whatsapp_business_id', $businessAccountId)->get();

        if ($companies->count() > 1) {
            Log::warning('Multiple tenants sharing same WhatsApp Business Account ID', [
                'business_account_id' => $businessAccountId,
                'tenant_count' => $companies->count(),
                'tenants' => $companies->pluck('identifier')->toArray()
            ]);
        }

        return $companies;
    }

    /**
     * Verify webhook signature from Meta
     */
    private function verifyWebhookSignature(Request $request): bool
    {
        $signature = $request->header('x-hub-signature-256');
        $appSecret = config('services.meta.app_secret'); // Use master app secret from config
        Log::warning($signature.' app Secret '.$appSecret);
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

    /**
     * ✅ Get error recommendations based on error code
     */
    public function getErrorRecommendations(string $errorCode): array
    {
        $recommendations = [
            '130472' => [
                'title' => 'User phone number is part of an experiment',
                'solutions' => [
                    'Use different phone numbers for testing',
                    'Add the number as a test user in WhatsApp Business Manager',
                    'Contact Meta support if this is a production number',
                    'Try sending to verified business contacts'
                ],
                'is_temporary' => true,
                'severity' => 'medium'
            ],
            '131047' => [
                'title' => 'Re-engagement message policy violation',
                'solutions' => [
                    'Wait for user to initiate conversation',
                    'Send only template messages within 24-hour window',
                    'Use approved template messages only',
                    'Ensure user has opted in to receive messages'
                ],
                'is_temporary' => false,
                'severity' => 'high'
            ],
            '132012' => [
                'title' => 'Template parameter format mismatch',
                'solutions' => [
                    'Check template parameter types (e.g., LOCATION vs TEXT)',
                    'Verify coordinate values for location templates',
                    'Ensure parameter count matches template definition'
                ],
                'is_temporary' => false,
                'severity' => 'high'
            ]
        ];
        
        return $recommendations[$errorCode] ?? [
            'title' => 'Unknown error',
            'solutions' => ['Contact WhatsApp support with error code: ' . $errorCode],
            'is_temporary' => false,
            'severity' => 'high'
        ];
    }
}