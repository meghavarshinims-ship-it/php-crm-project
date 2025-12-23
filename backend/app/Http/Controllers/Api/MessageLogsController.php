<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SendMessageRequest;
use App\Http\Resources\MessageLogResource;
use App\Models\Company;
use OwenIt\Auditing\Models\Audit;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Models\Tenant\MessageLog;
use App\Models\Tenant\WhatsAppPhoneNumber;
use App\Services\MessageService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\WhatsAppTemplate;
use App\Models\Tenant\Notification;
use Illuminate\Support\Str;

class MessageLogsController extends Controller
{
    protected MessageService $messageService;

    public function __construct(MessageService $messageService)
    {
        $this->messageService = $messageService;
    }

    public function send(SendMessageRequest $request, MessageService $messageService)
    { 
        $validated = $request->validated();
        $contact = Contact::findOrFail($validated['contact_id']);

        // Get attachments from request
        $attachments = $request->file('attachments', []);

        // Special handling for WhatsApp messages
        if ($validated['type'] === MessageLog::TYPE_WHATSAPP) {
            // If template_id is provided, always send template (no 24h window check needed)
            if (!empty($validated['template_id'])) {

                Log::info('Sending WhatsApp template message', [
                    'contact_id' => $contact->id,
                    'template_id' => $validated['template_id'],
                    'phone_no' => $validated['phone_no']
                ]);

                $template = WhatsAppTemplate::find($validated['template_id']);
        
                if (!$template) {
                    return apiResponse(422, 'Template not found');
                }

                // Check if template has required media components
                $requiredMedia = $this->checkTemplateMediaRequirements($template);
                
                if (!empty($requiredMedia['missing'])) {
                    return apiResponse(422, 'Template has missing media requirements', [
                        'missing_media' => $requiredMedia['missing'],
                        'template_components' => $template->components
                    ]);
                }

                // If no parameters provided, use contact name as default
                $templateParameters = $validated['template_parameters'] ?? [];
                
                if (empty($templateParameters)) {
                    $templateParameters = [$contact->first_name . ' ' . $contact->last_name ?? 'Customer'];
                }
                
                $log = $messageService->sendWhatsAppTemplate(
                    $contact,
                    $validated['phone_no'],
                    $validated['template_id'],
                    $templateParameters
                );
            } else {
                // For custom messages, check 24-hour window
                $canSendCustom = $this->messageService->canSendCustomTextMessage($contact);
                
                if (!$canSendCustom) {
                    return apiResponse(422, 'Template message required (outside 24h window)', [
                        'error' => 'template_id is required for this contact',
                        'can_send_custom' => false,
                        'reason' => 'Contact is outside 24-hour messaging window'
                    ]);
                }

                // Can send custom message - handle with or without attachments
                if (empty($validated['message']) && empty($attachments)) {
                    return apiResponse(422, 'Message content or attachment is required', [
                        'error' => 'Either message or attachment is required when sending custom WhatsApp message'
                    ]);
                }
                
                // Use WhatsApp-specific method that handles media upload
                $result = $messageService->sendWhatsAppMessage(
                    $contact,
                    $validated['phone_no'],
                    $validated['message'] ?? '',
                    $attachments
                );

                // Create message log
                $log = $contact->messageLogs()->create([
                    'type' => MessageLog::TYPE_WHATSAPP,
                    'to' => $validated['phone_no'],
                    'message' => $validated['message'] ?? '[Media message]',
                    'status' => $result->status,
                    'response' => json_encode($result->response),
                    'direction' => 'outgoing',
                    'is_read' => true,
                ]);

                // Store attachments locally for record keeping
                if (!empty($attachments)) {
                    foreach ($attachments as $file) {
                        $log->addMedia($file)->toMediaCollection('attachments');
                    }
                }
            }
        } else {
            // For SMS and Email, use regular send method
            $log = $messageService->send(
                $contact,
                $validated['type'],
                $validated['phone_no'],
                $validated['message'],
                $attachments
            );
        }

         // Create a concise, informative in-app notification for the agent
        /*try {
            $agent = $contact->agent ?? null;
            $contactName = trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? ''));
            if ($contactName === '') {
                $contactName = $contact->phone_no;
            }

            $typeLabel = strtoupper($validated['type']) === MessageLog::TYPE_WHATSAPP ? 'WhatsApp' : strtoupper($validated['type']);

            if (isset($template) && $template instanceof WhatsAppTemplate) {
                $title = "{$typeLabel} template sent to {$contactName}";
                $descParts = [
                    "Template: {$template->name}",
                    "To: {$validated['phone_no']}",
                    'Parameters: ' . (is_array($templateParameters) ? implode(', ', $templateParameters) : ($templateParameters ?? '—'))
                ];
            } else {
                $preview = Str::limit($validated['message'] ?? ($attachments ? '[Media]' : ''), 140);
                $title = "{$typeLabel} sent to {$contactName}";
                $descParts = [
                    "To: {$validated['phone_no']}",
                    "Message: {$preview}"
                ];
                if (!empty($attachments)) {
                    $descParts[] = 'Attachments: ' . count($attachments);
                }
            }

            Notification::create([
                'title'               => $title,
                'description'         => implode(' | ', $descParts),
                'related_model'       => 'MessageLog',
                'related_model_id'    => $log->id ?? null,
                'type'                => 'in_app',
                'created_by_user_id'  => $request->user()?->id ?? null,
                'assigned_to_user_id' => $contact?->id ?? null,
                'is_read'             => false,
                'is_email_sent'       => false,
                'is_active'           => true,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to create message notification', [
                'error' => $e->getMessage(),
                'contact_id' => $contact->id,
                'log_id' => $log->id ?? null,
            ]);
        }*/

        if ($log->status == false) {
            $statusCode = 500;
            $message = "Failed to send message";
        } else {
            $contact->updateContactUpdatedAt();
            $statusCode = 200;
            $message = "Message sent successfully";

            Contact::disableAuditing();
                $contact?->update([
                    "last_contacted_at" => now()
                ]);
            Contact::enableAuditing();
        }
        
        return apiResponse($statusCode, $message, $log);
    }
    private function checkTemplateMediaRequirements(WhatsAppTemplate $template): array
    {
        $missing = [];
        $required = [];
        
        if (!$template->components || !is_array($template->components)) {
            return ['missing' => $missing, 'required' => $required];
        }
        
        foreach ($template->components as $component) {
            if ($component['type'] === 'HEADER' && isset($component['format'])) {
                $format = $component['format'];
                
                if (in_array($format, ['IMAGE', 'VIDEO', 'DOCUMENT'])) {
                    $required[] = $format;
                    
                    // Check if media URL exists
                    $hasMedia = false;
                    
                    if (isset($template->media_urls[$format]['url'])) {
                        $hasMedia = true;
                    } elseif (isset($component['example']['header_handle'][0])) {
                        $hasMedia = true;
                    }
                    
                    if (!$hasMedia) {
                        $missing[] = $format;
                    }
                }
            }
        }
        
        return ['missing' => $missing, 'required' => $required];
    }

    public function getMessageLogs(Request $request, Contact $contact)
    {
        $lang = $request->get('lang', 'ar');
        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
        $logs = MessageLog::where("loggable_id", $contact->id)
            ->where("loggable_type", get_class($contact))
            ->when($request->filled('type'), function ($query) use ($request) {
                $query->where("type", $request->type);
            })
            ->when($request->filled('direction'), function ($query) use ($request) {
                $query->where("direction", $request->direction);
            })
            ->when($request->filled('is_read'), function ($query) use ($request) {
                $query->where("is_read", $request->boolean('is_read'));
            })
            ->orderBy('created_at', 'desc') // Most recent first
            ->paginate($request->get('per_page', 20));

        // Mark all incoming messages as read if requested
        if ($request->boolean('mark_as_read', true)) {
            MessageLog::where("loggable_id", $contact->id)
                ->where("loggable_type", get_class($contact))
                ->where("direction", "incoming")
                ->where("is_read", false)
                ->update(['is_read' => true]);
        }

        return apiResponse(200, "Logs retrieved successfully", MessageLogResource::collection($logs));
    }

    public function smsWebhook(Request $request)
    {
        $toNumber = $request->input('To');   // Your Twilio number
        $fromNumber = $request->input('From'); // Customer number
        $body = $request->input('Body');
        $numMedia   = (int) $request->input('NumMedia', 0);

        // 1. Find tenant dynamically by 'To' number
        $company = Company::where('twilio_number', $toNumber)->first();

        if (!$company) {
            // Fallback to 'skad' if not found
            $company = Company::where('identifier', 'skad')->first();

            if (!$company) {
                \Log::error("No tenant found and fallback 'skad' missing for SMS To: {$toNumber}");
                return response('No tenant found', 404);
            }

            \Log::warning("No tenant found for {$toNumber}, falling back to skad");
        }

        // 2. Switch DB connection
        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');
        
        $normalizeForm = ltrim($fromNumber, '+');

        // 3. Save SMS into tenant DB
        $contact = Contact::where('phone_no', $normalizeForm)->first();

        MessageLog::disableAuditing();
        $log = $contact->messageLogs()->create([
            'type'      => MessageLog::TYPE_SMS,
            'to'        => $toNumber,
            'message'   => $body,
            'status'    => true,
            'response'  => json_encode($request->all()),
            'direction' => 'inbound',
            'is_read'   => false,
        ]);
        MessageLog::enableAuditing();

        if ($numMedia > 0) {
            for ($i = 0; $i < $numMedia; $i++) {
                $mediaUrl = $request->input("MediaUrl{$i}");
                $mediaType = $request->input("MediaContentType{$i}");

                try {
                    $log->addMediaFromUrl($mediaUrl)->usingFileName(
                        "inbound_" . time() . "_{$i}." . (explode('/', $mediaType)[1] ?? 'bin')
                    )->toMediaCollection('attachments');
                } catch (\Exception $e) {
                    \Log::error('Failed saving inbound SMS media', [
                        'error' => $e->getMessage(),
                        'media_url' => $mediaUrl,
                        'message_log_id' => $log->id
                    ]);
                }
            }
        }

        $user = $contact->agent;

        Audit::create([
            'user_id' => $user->id,
            'user_type' => get_class($user),
            'auditable_id' => $log->id,
            'auditable_type' => get_class($log),
            'event' => "updated",
            'old_values' => null,
            'new_values'    => [
                'type'      => $log->type,
                'to'        => $log->to,
                'message'   => $log->message,
                'direction' => $log->direction,
            ],
            'url' => $request->fullUrl(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'tags' => null,
            "contact_id" => $contact->id
        ]);

        // Create in-app notification for agent assigned to contact
        try {
            $agent = $contact->agent ?? null;
            $contactName = trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? ''));
            if ($contactName === '') {
                $contactName = $contact->phone_no;
            }

            $preview = \Illuminate\Support\Str::limit($body ?? '', 80);
            $attachmentsCount = $log->getMedia('attachments')->count() ?? 0;

            // Title remains unchanged (contact name is used in frontend directly)
            $title = "SMS received from {$contactName}";
            
            // Description: show message preview or attachment info only
            if (!empty($preview)) {
                $description = $preview;
            } elseif ($attachmentsCount > 0) {
                $description = "📎 {$attachmentsCount} attachment" . ($attachmentsCount > 1 ? 's' : '');
            } else {
                $description = "New message received";
            }

            Notification::create([
                'title'               => $title,
                'description'         => $description,
                'related_model'       => 'MessageLog',
                'related_model_id'    => $log->id,
                'type'                => 'in_app',
                'created_by_user_id'  => null,
                'assigned_to_user_id' => $agent?->id ?? $user->id ?? null,
                'is_read'             => false,
                'is_email_sent'       => false,
                'is_active'           => true,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to create notification for inbound SMS', [
                'error' => $e->getMessage(),
                'message_log_id' => $log->id ?? null,
                'contact_id' => $contact->id
            ]);
        }

        return response('OK', 200);
    }


    public function deleteMessageLog(MessageLog $messageLog)
    {
        $messageLog->delete();

        return apiResponse(200, "Message Deleted successfully");
    }

    /**
     * Twilio webhook endpoint for incoming messages
     * This handles real-time incoming SMS and WhatsApp messages
     */
    public function receiveIncoming(Request $request)
    {
        try {
            // Validate required Twilio webhook parameters
            if (!$request->filled(['From', 'Body'])) {
                Log::warning('Twilio webhook missing required parameters', $request->all());
                return response('Missing required parameters', 400);
            }

            $from = $this->extractPhoneNumber($request->input('From'));
            $body = $request->input('Body');
            $messageSid = $request->input('MessageSid');
            $to = $this->extractPhoneNumber($request->input('To'));
            $messageType = $this->detectMessageType($request->input('From'));

            Log::info('Twilio webhook received', [
                'from' => $from,
                'original_from' => $request->input('From'),
                'to' => $to,
                'original_to' => $request->input('To'),
                'type' => $messageType,
                'message_sid' => $messageSid,
                'body_length' => strlen($body)
            ]);

            // Check if message already processed (duplicate webhook protection)
            if ($messageSid && $this->messageService->isMessageAlreadyProcessed($messageSid)) {
                Log::info('Message already processed, skipping', ['message_sid' => $messageSid]);
                return response('Message already processed', 200);
            }

            // Find which tenant this phone number belongs to
            $tenantContact = $this->messageService->findTenantByPhoneNumber($from);
            
            if (!$tenantContact) {
                Log::info('No tenant found for phone number', [
                    'phone_number' => $from,
                    'original_from' => $request->input('From'),
                    'message_sid' => $messageSid
                ]);
                return response('Contact not found', 200);
            }

            // Switch to the tenant's database
            $this->messageService->switchToTenantDatabase($tenantContact['company']);

            try {
                // Find the contact in the tenant database
                $contact = Contact::where('phone_no', $from)->first();
                
                if (!$contact) {
                    Log::warning('Contact not found in tenant database', [
                        'phone_number' => $from,
                        'original_from' => $request->input('From'),
                        'tenant' => $tenantContact['company']->identifier,
                        'message_sid' => $messageSid
                    ]);
                    return response('Contact not found', 200);
                }

                // Create message log entry with enhanced metadata
                $messageLog = $contact->messageLogs()->create([
                    'type' => $messageType,
                    'to' => $to,
                    'message' => $body,
                    'status' => true,
                    'response' => json_encode([
                        'sid' => $messageSid,
                        'from' => $request->input('From'),
                        'to' => $request->input('To'),
                        'direction' => 'inbound',
                        'date_sent' => $request->input('MessageSid') ? now()->toISOString() : null,
                        'webhook_received_at' => now()->toISOString(),
                        'twilio_webhook_data' => $request->all(),
                        'processed_by' => 'webhook'
                    ]),
                    'direction' => 'incoming',
                    'is_read' => false,
                ]);

                Log::info('Message saved via webhook', [
                    'message_sid' => $messageSid,
                    'tenant' => $tenantContact['company']->identifier,
                    'contact_id' => $contact->id,
                    'message_log_id' => $messageLog->id
                ]);

                return response('Message processed successfully', 200);

            } finally {
                // Always reset to master database
                $this->messageService->resetToMasterDatabase();
            }

        } catch (\Exception $e) {
            Log::error('Error processing Twilio webhook', [
                'error' => $e->getMessage(),
                'request_data' => $request->all(),
                'trace' => $e->getTraceAsString()
            ]);

            // Return 200 to Twilio to prevent retries for application errors
            return response('Error processing message', 200);
        }
    }

    /**
     * Extract clean phone number from Twilio format
     */
    private function extractPhoneNumber(string $phoneNumber): string
    {
        // Remove whatsapp: prefix if present
        $cleanNumber = str_replace('whatsapp:', '', $phoneNumber);
        
        // Remove any other prefixes that might exist
        $cleanNumber = preg_replace('/^[a-zA-Z]+:/', '', $cleanNumber);
        
        return $cleanNumber;
    }

    /**
     * Detect message type based on phone number format
     */
    private function detectMessageType(string $phoneNumber): string
    {
        // Check if it's a WhatsApp message
        if (str_contains($phoneNumber, 'whatsapp:')) {
            return MessageLog::TYPE_WHATSAPP;
        }
        
        // Default to SMS
        return MessageLog::TYPE_SMS;
    }

    /**
     * Mark message as read
     */
    public function markAsRead(MessageLog $messageLog)
    {
        $messageLog->update(['is_read' => true]);

        return apiResponse(200, "Message marked as read successfully");
    }

    /**
     * Mark multiple messages as read
     */
    public function markMultipleAsRead(Request $request)
    {
        $request->validate([
            'message_ids' => 'required|array',
            'message_ids.*' => 'exists:tenant.message_logs,id'
        ]);

        MessageLog::whereIn('id', $request->message_ids)
            ->update(['is_read' => true]);

        return apiResponse(200, "Messages marked as read successfully");
    }

    /**
     * Get message statistics for a contact
     */
    public function getMessageStats(Contact $contact)
    {
        $stats = $this->messageService->getContactMessageStats($contact, 7);

        return apiResponse(200, "Message statistics retrieved successfully", $stats);
    }
    /**
     * Check if contact can receive custom WhatsApp message (within 24h window)
     */
    public function canSendCustomMessage(Contact $contact) 
    {
        try {
            $canSend = $this->messageService->canSendCustomTextMessage($contact);

            $selectedWaba = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
            $activeWhatsAppNumber = WhatsAppPhoneNumber::where('is_active', true)->where('business_account_id', $selectedWaba)->first();

            $data = [
                'whatsapp_from_number' => $activeWhatsAppNumber ? $activeWhatsAppNumber->display_phone_number : null,
                'can_send_custom' => $canSend
            ];

            $message = $canSend 
                ? 'Contact can receive custom WhatsApp messages (within 24h window)'
                : 'Contact requires template message (outside 24h window)';

            return apiResponse(200, $message, $data);

        } catch (\Exception $e) {
            Log::error('Error checking if contact can send custom message', [
                'contact_id' => $contact->id,
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Error checking message sending capability', [
                'error' => $e->getMessage()
            ]);
        }
    }
}
