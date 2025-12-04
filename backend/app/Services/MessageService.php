<?php

namespace App\Services;

use App\Models\Company;
use App\Models\Tenant\Contact;
use App\Models\Tenant\MessageLog;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Twilio\Rest\Client;
use App\Models\Tenant\WhatsAppPhoneNumber;
use App\Models\Tenant\Integration;
use App\Models\Tenant\WhatsAppTemplate;

class MessageService
{
    protected $twilioClient;

    protected $fromNumber;

    public function __construct()
    {
        // Donâ€™t fetch from tenant DB here â€” only initialize empty
        $this->twilioClient = null;
        $this->fromNumber = null;
    }

    /**
     * Initialize Twilio client from tenant integration dynamically
     */
    protected function initTwilio()
    {
        if ($this->twilioClient) {
            return; // already initialized
        }

        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();

        if (!$integration) {
            throw new \Exception("Twilio integration not configured for this tenant!");
        }
    
        $value = json_decode($integration->value);

        $sid   = $value->TWILIO_SID ?? null;
        $token = $value->TWILIO_TOKEN ?? null;
        if (!is_null(auth()->user()->phone_no)) {
            $from  = $value->TWILIO_FROM ?? null;
        }else{
            $from  = auth()->user()->phone_no;
        }
        
        if (!$sid || !$token || !$from) {
            throw new \Exception("Twilio credentials missing in DB integration!");
        }

        $this->twilioClient = new \Twilio\Rest\Client($sid, $token);
        $this->fromNumber   = $from;
        
    }


    /**
     * Send a message via Twilio
     */
    public function send($model, $type, $to, $message, $attachments = [])
    {
        $this->initTwilio();
        
        $tenant = request()->attributes->get('requestIdentifier');

        // Step 1: Create log first
        $log = $model->messageLogs()->create([
            'type'      => $type,
            'to'        => $to,
            'message'   => $message,
            'status'    => false,
            'response'  => null,
            'direction' => 'outgoing',
            'is_read'   => true,
        ]);

        // Step 2: Store attachments (if any)
        if (!empty($attachments)) {
            foreach ($attachments as $file) {
                $log->addMedia($file)->toMediaCollection('attachments');
            }
        }

        try {
            $params = [
                'from' => $this->fromNumber,
                'body' => $message,
            ];
            
            // // 🔹 Override "from" dynamically based on recipient country
            // if (str_starts_with($to, '+44')) {
            //     // Option A: Use UK Twilio number
            //     // $params['from'] = '+447XXXXXXXXX';
    
            //     // Option B: Use Alphanumeric Sender ID (one-way only)
            //     $params['from'] = 'Arches'; // up to 11 chars, no spaces
            // }
            
            $countryCode = substr($to, 0, 3); // e.g. +44, +91, +1 etc

            if ($countryCode === '+44') {
                // UK number → use UK-specific sender
                $params['from'] = 'YourBrand'; // or your UK Twilio number
            } else {
                // Default → US number from DB
                $params['from'] = $this->fromNumber;
            }
            if ($type === MessageLog::TYPE_WHATSAPP) {

                $selectedWaba = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
                $activeWhatsAppNumber = WhatsAppPhoneNumber::where('is_active', true)->where('business_account_id', $selectedWaba)->first();
                if ($activeWhatsAppNumber) {
                    $params['from'] = "whatsapp:" . $activeWhatsAppNumber->display_phone_number;
                } else {
                    throw new \Exception('No active WhatsApp phone number found');
                }
                $to = "whatsapp:{$to}";

                $mediaUrls = $log->getMedia('attachments')->map->getFullUrl()->toArray();
                if (!empty($mediaUrls)) {
                    $params['mediaUrl'] = $mediaUrls;
                    // $params['mediaUrl'] = ["https://demo.twilio.com/owl.png"]; // it's for local testing
                }
            }

            if ($type === MessageLog::TYPE_MMS) {
                $mediaUrls = $log->getMedia('attachments')->map->getFullUrl()->toArray();
                if (!empty($mediaUrls)) {
                    $params['mediaUrl'] = $mediaUrls;
                    // $params['mediaUrl'] = ["https://demo.twilio.com/owl.png"]; // it's for local testing
                }
            }

            // ðŸš¨ For SMS â†’ don't add mediaUrl (Twilio rejects it)
            // $params stays simple

            if ($type === MessageLog::TYPE_WHATSAPP) {

                $result = $this->sendWhatsAppMessage(
                    $model,
                    $to,
                    $message,
                    $attachments
                );

                $traceId="";
                if($result->status==true){
                    $traceId = $result->traceId;

                    $log->update([
                        'status'   => true,
                        'response' => json_encode([
                            'sid' => $traceId,
                            'direction' => 'outbound',
                            'processed_at' => now()->toISOString(),
                            'processed_by' => 'api'
                        ]),
                    ]);
                }else{

                    $log->update([
                        'status'   => false,
                        'response' => json_encode([
                            'error' => $result->response['error']['message'],
                            'direction' => 'outbound',
                            'processed_at' => now()->toISOString(),
                            'processed_by' => 'api'
                        ]),
                    ]);

                }

            }else{
                $result = $this->twilioClient->messages->create($to, $params);
                $traceId = $result->sid;

                 $log->update([
                    'status'   => true,
                    'response' => json_encode([
                        'sid' => $traceId,
                        'direction' => 'outbound',
                        'processed_at' => now()->toISOString(),
                        'processed_by' => 'api'
                    ]),
                ]);
            }
            

           

        } catch (\Exception $e) {
             Log::error('$params',[$params,$e->getMessage()]);
           
            Log::error('Failed to send message via Twilio', [
                'error' => $e->getMessage(),
                'to' => $to,
                'type' => $type,
                'tenant' => $tenant
            ]);

            $log->update([
                'status'   => false,
                'response' => json_encode([
                    'error' => $e->getMessage(),
                    'direction' => 'outbound',
                    'processed_at' => now()->toISOString(),
                    'processed_by' => 'api'
                ]),
            ]);
        }

        return $log;
    }

    /**
     * Fetch messages from Twilio within a date range
     */
    public function fetchMessages(\DateTime $dateFrom, int $limit = 50): array
    {
        $this->initTwilio();

        try {
            $messages = $this->twilioClient->messages->read([
                'dateSentAfter' => $dateFrom,
                'limit' => $limit
            ], $limit);

            return iterator_to_array($messages);
        } catch (\Exception $e) {
            Log::error('Failed to fetch messages from Twilio', [
                'error' => $e->getMessage(),
                'date_from' => $dateFrom->format('Y-m-d H:i:s'),
                'limit' => $limit
            ]);
            throw $e;
        }
    }

    /**
     * Process a Twilio message and save it to the appropriate tenant
     * Handles both inbound (incoming) and outbound (replies) messages
     */
    public function processIncomingMessage($message): bool
    {
        // ========================================
        // SANDBOX MESSAGE CLEANING - DIRECT APPROACH
        // ========================================
        // Always clean sandbox messages to extract real content
        // This removes warnings like "You said :" and "Configure your WhatsApp Sandbox..."
        
        $originalBody = $message->body;
        $cleanedBody = $this->cleanSandboxMessage($message->body);
        
        // If cleaning produced a different result, log it
        if ($originalBody !== $cleanedBody) {
            Log::info('Cleaned sandbox message', [
                'message_sid' => $message->sid,
                'original' => $originalBody,
                'cleaned' => $cleanedBody
            ]);
        }
        
        // Update message body with cleaned content
        $message->body = $cleanedBody;

        // Extract phone number (remove whatsapp: prefix if present)
        $fromNumber = $this->extractPhoneNumber($message->from);
        
        // Determine message type
        $messageType = $this->detectMessageType($message->from);

        // For outbound messages, we need to find the contact by the 'to' field
        // For inbound messages, we use the 'from' field
        $phoneNumberToSearch = $message->direction === 'inbound' ? $fromNumber : $this->extractPhoneNumber($message->to);

        // Find which tenant this phone number belongs to
        $tenantContact = $this->findTenantByPhoneNumber($phoneNumberToSearch);
        
        if (!$tenantContact) {
            Log::info('No tenant found for phone number', [
                'phone_number' => $phoneNumberToSearch,
                'original_from' => $message->from,
                'original_to' => $message->to,
                'direction' => $message->direction,
                'message_sid' => $message->sid
            ]);
            return false;
        }

        // Switch to the tenant's database
        $this->switchToTenantDatabase($tenantContact['company']);

        try {
            // Find the contact in the tenant database
            $contact = Contact::where('phone_no', $phoneNumberToSearch)->first();
            
            if (!$contact) {
                Log::warning('Contact not found in tenant database', [
                    'phone_number' => $phoneNumberToSearch,
                    'original_from' => $message->from,
                    'original_to' => $message->to,
                    'direction' => $message->direction,
                    'tenant' => $tenantContact['company']->identifier,
                    'message_sid' => $message->sid
                ]);
                return false;
            }

            // Determine message direction for storage
            $storageDirection = $message->direction === 'inbound' ? 'incoming' : 'outgoing';

            // Create message log entry
            $messageLog = $contact->messageLogs()->create([
                'type' => $messageType,
                'to' => $this->extractPhoneNumber($message->to),
                'message' => $message->body,
                'status' => $message->errorCode ? false : true, // Check for errors
                'response' => $this->formatTwilioResponse($message),
                'direction' => $storageDirection,
                'is_read' => $storageDirection === 'outgoing', // Outgoing messages are read by default
            ]);

            Log::info('Message saved to tenant database', [
                'message_sid' => $message->sid,
                'tenant' => $tenantContact['company']->identifier,
                'contact_id' => $contact->id,
                'message_log_id' => $messageLog->id,
                'from_number' => $fromNumber,
                'to_number' => $this->extractPhoneNumber($message->to),
                'original_from' => $message->from,
                'original_to' => $message->to,
                'direction' => $message->direction,
                'storage_direction' => $storageDirection
            ]);

            return true;

        } finally {
            // Always reset to master database
            $this->resetToMasterDatabase();
        }
    }

    /**
     * Check if message is a Twilio WhatsApp Sandbox template
     */
    private function isSandboxTemplateMessage(string $body): bool
    {
        $sandboxPatterns = [
            'Configure your WhatsApp Sandbox\'s Inbound URL',
            'You said :',
            'This is a WhatsApp Sandbox message',
            'Sandbox message'
        ];

        foreach ($sandboxPatterns as $pattern) {
            if (str_contains($body, $pattern)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Clean sandbox message to extract only the real content
     */
    private function cleanSandboxMessage(string $body): string
    {
        // Remove common sandbox prefixes and warnings
        $cleaned = $body;
        
        // Remove "You said :" prefix
        if (str_contains($cleaned, 'You said :')) {
            $cleaned = preg_replace('/^You said\s*:\s*/i', '', $cleaned);
        }
        
        // Remove sandbox configuration warnings
        $cleaned = preg_replace('/\s*Configure your WhatsApp Sandbox\'s Inbound URL.*$/i', '', $cleaned);
        $cleaned = preg_replace('/\s*This is a WhatsApp Sandbox message.*$/i', '', $cleaned);
        
        // Clean up extra whitespace and newlines
        $cleaned = trim($cleaned);
        $cleaned = preg_replace('/\n+/', ' ', $cleaned);
        $cleaned = preg_replace('/\s+/', ' ', $cleaned);
        
        return $cleaned;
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
     * Find which tenant a phone number belongs to
     */
    public function findTenantByPhoneNumber(string $phoneNumber): ?array
    {
        // Get all companies
        $companies = Company::with('database')->get();
        
        foreach ($companies as $company) {
            try {
                // Switch to this tenant's database temporarily
                $this->switchToTenantDatabase($company);
                
                // Check if a contact with this phone number exists
                $contact = Contact::where('phone_no', $phoneNumber)->first();
                
                if ($contact) {
                    // Reset to master database
                    $this->resetToMasterDatabase();
                    return [
                        'company' => $company,
                        'contact' => $contact
                    ];
                }
                
                // Reset to master database
                $this->resetToMasterDatabase();
                
            } catch (\Exception $e) {
                Log::warning('Failed to check tenant database', [
                    'tenant' => $company->identifier,
                    'error' => $e->getMessage()
                ]);
                
                // Reset to master database on error
                $this->resetToMasterDatabase();
                continue;
            }
        }
        
        return null;
    }

    /**
     * Check if a message has already been processed
     */
    public function isMessageAlreadyProcessed(string $messageSid): bool
    {
        // Check in all tenant databases
        $companies = Company::with('database')->get();
        
        foreach ($companies as $company) {
            try {
                $this->switchToTenantDatabase($company);
                
                $exists = MessageLog::where('response', 'like', '%"sid":"' . $messageSid . '"%')->exists();
                
                $this->resetToMasterDatabase();
                
                if ($exists) {
                    return true;
                }
                
            } catch (\Exception $e) {
                $this->resetToMasterDatabase();
                continue;
            }
        }
        
        return false;
    }

    /**
     * Switch to a specific tenant's database
     */
    public function switchToTenantDatabase(Company $company): void
    {
        $database = $company->database;
        
        if (!$database) {
            throw new \Exception("Database configuration not found for company: {$company->identifier}");
        }

        $config = $database->getConnectionConfig();
        
        // Set the tenant connection configuration
        Config::set('database.connections.tenant', $config);
        
        // Clear connection cache and reconnect
        DB::purge('tenant');
        DB::reconnect('tenant');
        
        // Set as default connection
        DB::setDefaultConnection('tenant');
    }

    /**
     * Reset back to master database
     */
    public function resetToMasterDatabase(): void
    {
        // Reset to master database
        DB::setDefaultConnection('mysql');
        
        // Clear tenant connection
        DB::purge('tenant');
    }

    /**
     * Format Twilio message response for storage
     */
    private function formatTwilioResponse($message): string
    {
        return json_encode([
            'sid' => $message->sid,
            'from' => $message->from,
            'to' => $message->to,
            'direction' => $message->direction,
            'date_sent' => $message->dateSent,
            'date_updated' => $message->dateUpdated,
            'error_code' => $message->errorCode,
            'error_message' => $message->errorMessage,
            'num_segments' => $message->numSegments,
            'num_media' => $message->numMedia,
            'price' => $message->price,
            'price_unit' => $message->priceUnit,
            'processed_at' => now()->toISOString(),
            'processed_by' => 'command'
        ]);
    }

    /**
     * Get message statistics for a specific tenant
     */
    public function getTenantMessageStats(Company $company, int $days = 30): array
    {
        try {
            $this->switchToTenantDatabase($company);
            
            $stats = [
                'total_messages' => MessageLog::count(),
                'incoming_messages' => MessageLog::where('direction', 'incoming')->count(),
                'outgoing_messages' => MessageLog::where('direction', 'outgoing')->count(),
                'sms_count' => MessageLog::where('type', MessageLog::TYPE_SMS)->count(),
                'whatsapp_count' => MessageLog::where('type', MessageLog::TYPE_WHATSAPP)->count(),
                'unread_messages' => MessageLog::where('is_read', false)->count(),
                'recent_messages' => MessageLog::where('created_at', '>=', now()->subDays($days))->count(),
            ];
            
            $this->resetToMasterDatabase();
            return $stats;
            
        } catch (\Exception $e) {
            $this->resetToMasterDatabase();
            Log::error('Failed to get tenant message stats', [
                'tenant' => $company->identifier,
                'error' => $e->getMessage()
            ]);
            return [];
        }
    }

    /**
     * Get message statistics for a specific contact
     */
    public function getContactMessageStats(Contact $contact, int $days = 30): array
    {
        return [
            'total_messages' => $contact->messageLogs()->count(),
            'incoming_messages' => $contact->messageLogs()->where('direction', 'incoming')->count(),
            'outgoing_messages' => $contact->messageLogs()->where('direction', 'outgoing')->count(),
            'sms_count' => $contact->messageLogs()->where('type', MessageLog::TYPE_SMS)->count(),
            'whatsapp_count' => $contact->messageLogs()->where('type', MessageLog::TYPE_WHATSAPP)->count(),
            'unread_messages' => $contact->messageLogs()->where('is_read', false)->count(),
            'recent_messages' => $contact->messageLogs()->where('created_at', '>=', now()->subDays($days))->count(),
        ];
    }

    /**
     * Check if a message is a reply that should be captured
     */
    public function shouldCaptureMessage($message): bool
    {
        // Log message details for debugging
        Log::info('Checking message direction', [
            'sid' => $message->sid,
            'direction' => $message->direction,
            'from' => $message->from,
            'to' => $message->to,
            'body' => substr($message->body, 0, 100) . '...'
        ]);

        // We ONLY want to capture INBOUND messages (messages coming TO your Twilio number)
        // We DON'T want to capture OUTBOUND messages (messages you're sending OUT)
        
        if ($message->direction === 'inbound') {
            return true; // External contact sending message to you - CAPTURE THIS
        }
        
        // Skip outbound and outbound-api messages - these are messages YOU send
        if ($message->direction === 'outbound' || $message->direction === 'outbound-api') {
            return false; // Your system's outgoing messages - DON'T CAPTURE
        }

        return false; // Any other direction - don't capture
    }

    public function sendWhatsAppMessage(Contact $contact, string $phoneNo, string $message, $attachments = [])
    {
        $selectedWaba = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
        $activeWhatsAppNumber = WhatsAppPhoneNumber::where('is_active', true)->where('business_account_id', $selectedWaba)->first();
        if ($activeWhatsAppNumber) {
            $phoneNumberId = $activeWhatsAppNumber->phone_number_id;
        } else {
            throw new \Exception('No active WhatsApp phone number found');
        }
        $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
    
        if (!$phoneNumberId || !$accessToken) {
            throw new \Exception('WhatsApp API credentials not configured');
        }
        
        $endpoint = "https://graph.facebook.com/v23.0/{$phoneNumberId}/messages";
        $cleanPhoneNo = preg_replace('/[^0-9]/', '', $phoneNo);
        
        // Check if contact has messaged us in the last 24 hours
        $canSendText = $this->canSendCustomTextMessage($contact);
        
        if ($canSendText) {
            // Handle attachments for custom message
            if (!empty($attachments)) {
                // For WhatsApp, we can only send one media at a time
                $attachment = $attachments[0]; // Take first attachment
                
                // Upload media to WhatsApp
                $mediaResult = $this->uploadMediaToWhatsApp($attachment);
                
                if (!$mediaResult['success']) {
                    throw new \Exception('Failed to upload media: ' . $mediaResult['error']);
                }
                
                // Determine media type
                $mimeType = $attachment->getMimeType();
                $mediaType = 'document'; // default
                
                if (str_starts_with($mimeType, 'image/')) {
                    $mediaType = 'image';
                } elseif (str_starts_with($mimeType, 'video/')) {
                    $mediaType = 'video';
                } elseif (str_starts_with($mimeType, 'audio/')) {
                    $mediaType = 'audio';
                }
                
                // Send media message
                $payload = [
                    'messaging_product' => 'whatsapp',
                    'recipient_type' => 'individual',
                    'to' => $cleanPhoneNo,
                    'type' => $mediaType,
                    $mediaType => [
                        'id' => $mediaResult['media_id']
                    ]
                ];
                
                // Add caption for image, video, document
                if (in_array($mediaType, ['image', 'video', 'document']) && !empty($message)) {
                    $payload[$mediaType]['caption'] = $message;
                }
                
                Log::info('Sending WhatsApp media message', [
                    'media_type' => $mediaType,
                    'media_id' => $mediaResult['media_id'],
                    'has_caption' => !empty($message)
                ]);
            } else {
                // Send text message without media
                $payload = [
                    'messaging_product' => 'whatsapp',
                    'recipient_type' => 'individual',
                    'to' => $cleanPhoneNo,
                    'type' => 'text',
                    'text' => [
                        'preview_url' => false,
                        'body' => $message
                    ]
                ];
                
                Log::info('Sending WhatsApp text message (within 24h window)');
            }
        } else {
            // Send template message (outside 24h window - attachments not supported in templates)
            $payload = [
                'messaging_product' => 'whatsapp',
                'to' => $cleanPhoneNo,
                'type' => 'template',
                'template' => [
                    'name' => 'hello_world',
                    'language' => [
                        'code' => 'en_US'
                    ]
                ]
            ];
            
            Log::info('Sending WhatsApp template message (outside 24h window)');
        }
        
        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . $accessToken,
            'Content-Type' => 'application/json',
        ])->post($endpoint, $payload);
        
        Log::info('WhatsApp API response', [
            'status' => $response->status(),
            'body' => $response->body()
        ]);
        
        if ($response->successful()) {
            $responseData = $response->json();
            $whatsappMessageId = $responseData['messages'][0]['id'] ?? 'unknown';
            return (object) [
                'traceId' => $whatsappMessageId,
                'status' => true,
                'response' => $responseData,
                'whatsapp_message_id' => $whatsappMessageId
            ];
        } else {
            return (object) [
                'traceId' => 'failed',
                'status' => false,
                'response' => $response->json(),
            ];
        }
    } 

    /**
     * Send WhatsApp template message
     */
    public function sendWhatsAppTemplate(Contact $contact, string $phoneNo, int $templateId, array $parameters = []): MessageLog
    {
        try {
            // Get template details
            $template = WhatsAppTemplate::findOrFail($templateId);
             
            // Get WhatsApp credentials from integrations
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            //$accessToken = "EAASwhZCZCXiVYBQMlO3XfIVzReCqrMJjhcabk5TYHWrXMN76oG8IUZBzZCdFIh3d4zZCe5IKrfzKM0Y3tOoRL9CPJBOS0Ggk2kVcb5lSsQfD73YPMOz7x6rZCpebAQwsyHGVSrZCDnoE2EUoWSzErrwVZCOERNgcxTo2DYvp6c3KcOZCcsyEuVR5tLPfppzchfYQvRAZDZD";
            //$accessToken = "EAASwhZCZCXiVYBQARgKeHFXRCguwp3Qo9YEfIjLQlyFD2q8NbzMPRUq4nd1seSbkd6olJE4HDB5Jgh1PHsXbQa3IOJh8KZCC8qwRUcxOxxdgy0bLow6G1VJ6CltZAluPrukAqxcztXYgyWjhd1eEoppFPPr3HisQqvDAelsTEE1oQTS6i4yuMMAF2GIo6ZA0FjAZDZD";
             Log::error('$accessToken', [$accessToken]);
            $selectedWaba = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
            $activeWhatsAppNumber = WhatsAppPhoneNumber::where('is_active', true)->where('business_account_id', $selectedWaba)->first();
            
            if ($activeWhatsAppNumber) {
                $phoneNumberId = $activeWhatsAppNumber->phone_number_id;
            } else {
                throw new \Exception('No active WhatsApp phone number found');
            }
            
            if (!$accessToken || !$phoneNumberId) {
                throw new \Exception('WhatsApp integration not configured');
            }
            
            $cleanPhoneNo = preg_replace('/[^0-9]/', '', $phoneNo);
            
            // Prepare template payload
            $payload = [
                'messaging_product' => 'whatsapp',
                'to' => $cleanPhoneNo,
                'type' => 'template',
                'template' => [
                    'name' => $template->name,
                    'language' => [
                        'code' => $template->language ?? 'en'
                    ]
                ]
            ];

            // Build template components from the template structure
            $components = $this->buildTemplateComponents($template, $parameters, $contact);
            
            if (!empty($components)) {
                $payload['template']['components'] = $components;
            }

            Log::info('Sending WhatsApp template', [
                'template_name' => $template->name,
                'parameters' => $parameters,
                'components' => $components,
                'payload' => $payload
            ]);

            // Send template message via Facebook Graph API
            $response = Http::withToken($accessToken)
                ->post("https://graph.facebook.com/v23.0/{$phoneNumberId}/messages", $payload);

            // Create message log
            $messageLog = $contact->messageLogs()->create([
                'type' => MessageLog::TYPE_WHATSAPP,
                'to' => $phoneNo,
                //'message' => "Template: {$template->name}" . (!empty($parameters) ? " | Params: " . json_encode($parameters) : ""),
                'message' => "Template: {$template->name}",
                'status' => $response->successful(),
                'response' => json_encode($response->json()),
                'direction' => 'outgoing',
                'is_read' => true,
                'template_id' => $templateId,
                'template_name' => $template->name,
                'template_parameters' => json_encode($parameters)
            ]);

            if ($response->successful()) {
                Log::info('WhatsApp template message sent successfully', [
                    'contact_id' => $contact->id,
                    'template_id' => $templateId,
                    'template_name' => $template->name,
                    'phone_no' => $phoneNo,
                    'message_log_id' => $messageLog->id
                ]);
            } else {
                Log::error('Failed to send WhatsApp template messagesss', [
                    'contact_id' => $contact->id,
                    'template_id' => $templateId,
                    'phone_no' => $phoneNo,
                    'error' => $response->json(),
                    'status_code' => $response->status(),
                    'phone_no_id' => 'https://graph.facebook.com/v23.0/{$phoneNumberId}/messages',
                    '$phoneNumberId' => $phoneNumberId,
                    '$payload'    => $payload
                ]);
            }

            return $messageLog;

        } catch (\Exception $e) {
            Log::error('Error sending WhatsApp template message', [
                'contact_id' => $contact->id,
                'template_id' => $templateId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Create failed message log
            return $contact->messageLogs()->create([
                'type' => MessageLog::TYPE_WHATSAPP,
                'to' => $phoneNo,
                'message' => "Failed to send template: " . $e->getMessage(),
                'status' => false,
                'response' => json_encode(['error' => $e->getMessage()]),
                'direction' => 'outgoing',
                'is_read' => true,
                'template_id' => $templateId
            ]);
        }
    }

    /**
     * Build template components based on template structure and parameters
     */
    private function buildTemplateComponents(WhatsAppTemplate $template, array $parameters, Contact $contact): array
    {
        $components = [];

        if (!$template->components || !is_array($template->components)) {
            return $components;
        }
        
        foreach ($template->components as $component) {
            // Handle HEADER component
            if ($component['type'] === 'HEADER') {
                if (isset($component['format'])) {
                    switch ($component['format']) {
                        case 'IMAGE':
                            // Try to get image from media_urls or example
                            $imageUrl = null;
                            
                            if (isset($template->media_urls['IMAGE']['url'])) {
                                $imageUrl = $template->media_urls['IMAGE']['url'];
                            } elseif (isset($component['example']['header_handle'][0])) {
                                $imageUrl = $component['example']['header_handle'][0];
                            }
                            
                            if ($imageUrl) {
                                $components[] = [
                                    'type' => 'header',
                                    'parameters' => [
                                        [
                                            'type' => 'image',
                                            'image' => [
                                                'link' => $imageUrl
                                            ]
                                        ]
                                    ]
                                ];
                                
                                Log::info('Added image header from media_urls', [
                                    'image_url' => $imageUrl
                                ]);
                            } else {
                                Log::warning('Image header required but no image URL found', [
                                    'template_id' => $template->id,
                                    'template_name' => $template->name
                                ]);
                            }
                            break;
                            
                        case 'VIDEO':
                            $videoParam = null;
                            
                            // Only use public URLs for video templates (same as IMAGE)
                            if (isset($template->media_urls['VIDEO']['url'])) {
                                $videoUrl = $template->media_urls['VIDEO']['url'];
                                
                                // Make sure it's a full public URL
                                if (!str_starts_with($videoUrl, 'http')) {
                                    $videoUrl = url($videoUrl); // Convert to full URL
                                }
                                
                                $videoParam = [
                                    'type' => 'video',
                                    'video' => [
                                        'link' => $videoUrl
                                    ]
                                ];
                                
                                Log::info('Using video URL for template (same as image)', [
                                    'video_url' => $videoUrl
                                ]);
                            }
                            
                            if ($videoParam) {
                                $components[] = [
                                    'type' => 'header',
                                    'parameters' => [$videoParam]
                                ];
                            } else {
                                Log::warning('Video header required but no valid video URL found', [
                                    'template_id' => $template->id,
                                    'template_name' => $template->name
                                ]);
                            }
                            break;
                            
                        case 'DOCUMENT':
                            $documentParam = null;
                            
                            // Only use public URLs for document templates (same as IMAGE)
                            if (isset($template->media_urls['DOCUMENT']['url'])) {
                                $documentUrl = $template->media_urls['DOCUMENT']['url'];
                                
                                // Make sure it's a full public URL
                                if (!str_starts_with($documentUrl, 'http')) {
                                    $documentUrl = url($documentUrl); // Convert to full URL
                                }
                                
                                $documentParam = [
                                    'type' => 'document',
                                    'document' => [
                                        'link' => $documentUrl,
                                        'filename' => $template->media_urls['DOCUMENT']['filename'] ?? basename($documentUrl)
                                    ]
                                ];
                                
                                Log::info('Using document URL for template (same as image)', [
                                    'document_url' => $documentUrl,
                                    'filename' => $template->media_urls['DOCUMENT']['filename'] ?? basename($documentUrl)
                                ]);
                            }
                            
                            if ($documentParam) {
                                $components[] = [
                                    'type' => 'header',
                                    'parameters' => [$documentParam]
                                ];
                            } else {
                                Log::warning('Document header required but no valid document URL found', [
                                    'template_id' => $template->id,
                                    'template_name' => $template->name
                                ]);
                            }
                            break;

                        case 'LOCATION':
                            // Handle location header
                            $locationParam = null;
                            
                            // First check if location data is available in media_urls
                            if (isset($template->media_urls['LOCATION'])) {
                                $locationData = $template->media_urls['LOCATION'];
                                
                                // Build location parameter
                                $locationParam = [
                                    'type' => 'location',
                                    'location' => []
                                ];
                                
                                // Add required fields
                                if (isset($locationData['latitude']) && isset($locationData['longitude'])) {
                                    $locationParam['location']['latitude'] = (float) $locationData['latitude'];
                                    $locationParam['location']['longitude'] = (float) $locationData['longitude'];
                                }
                                
                                // Add optional fields
                                if (isset($locationData['name'])) {
                                    $locationParam['location']['name'] = $locationData['name'];
                                }
                                
                                if (isset($locationData['address'])) {
                                    $locationParam['location']['address'] = $locationData['address'];
                                }
                                
                                Log::info('Using location data from media_urls', [
                                    'location_data' => $locationData,
                                    'location_param' => $locationParam
                                ]);
                            } else {
                                // Fallback: use default location or from parameters
                                // You can modify this to use location from parameters if needed
                                $locationParam = [
                                    'type' => 'location',
                                    'location' => [
                                        'latitude' => 19.0760, // Default Mumbai coordinates
                                        'longitude' => 72.8777,
                                        'name' => 'Default Location',
                                        'address' => 'Mumbai, India'
                                    ]
                                ];
                                
                                Log::info('Using default location (no location data found in template)', [
                                    'template_id' => $template->id,
                                    'default_location' => $locationParam['location']
                                ]);
                            }
                            
                            if ($locationParam) {
                                $components[] = [
                                    'type' => 'header',
                                    'parameters' => [$locationParam]
                                ];
                            }
                            break;
                            
                        case 'TEXT':
                            // Handle text headers with variables
                            if (isset($component['text'])) {
                                $headerPlaceholderCount = preg_match_all('/\{\{(\d+)\}\}/', $component['text'], $matches);
                                
                                if ($headerPlaceholderCount > 0) {
                                    $headerParameters = [];
                                    for ($i = 0; $i < $headerPlaceholderCount; $i++) {
                                        $paramValue = $parameters[$i] ?? 'Customer';
                                        $headerParameters[] = [
                                            'type' => 'text',
                                            'text' => $paramValue
                                        ];
                                    }
                                    
                                    $components[] = [
                                        'type' => 'header',
                                        'parameters' => $headerParameters
                                    ];
                                }
                            }
                            break;
                    }
                }
            }
            
            // Handle BODY component (existing code)
            if ($component['type'] === 'BODY' && isset($component['text'])) {
                $placeholderCount = preg_match_all('/\{\{(\d+)\}\}/', $component['text'], $matches);
                
                if ($placeholderCount > 0) {
                    $bodyParameters = [];
                    
                    if (empty($parameters)) {
                        $parameters = [$contact->name ?? 'Customer'];
                    }
                    
                    for ($i = 0; $i < $placeholderCount; $i++) {
                        $paramValue = $parameters[$i] ?? 'Customer';
                        $bodyParameters[] = [
                            'type' => 'text',
                            'text' => $paramValue
                        ];
                    }
                    
                    $components[] = [
                        'type' => 'body',
                        'parameters' => $bodyParameters
                    ];
                }
            }
        }
        
        return $components;
    }

    /**
     * Check if URL is publicly accessible (not a Facebook internal URL)
     */
    private function isPubliclyAccessibleUrl(string $url): bool
    {
        // Facebook/WhatsApp internal URLs are not reliable for template sending
        $internalDomains = [
            'scontent.whatsapp.net',
            'scontent.facebook.com',
            'scontent-',
            'lookaside.fbsbx.com'
        ];
        
        foreach ($internalDomains as $domain) {
            if (str_contains($url, $domain)) {
                return false;
            }
        }
        
        // Check if URL starts with https and is properly formatted
        return filter_var($url, FILTER_VALIDATE_URL) && str_starts_with($url, 'https://');
    }

    /**
     * Upload media to WhatsApp and get media ID
     */
    private function uploadMediaToWhatsApp($file): array
    {
        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            $selectedWaba = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
            $activeWhatsAppNumber = WhatsAppPhoneNumber::where('is_active', true)->where('business_account_id', $selectedWaba)->first();
    
            if (!$activeWhatsAppNumber || !$accessToken) {
                return [
                    'success' => false,
                    'error' => 'WhatsApp configuration not found'
                ];
            }
    
            $phoneNumberId = $activeWhatsAppNumber->phone_number_id;
    
            // Upload media using cURL
            $curl = curl_init();
    
            $postFields = [
                'messaging_product' => 'whatsapp',
                'file' => new \CURLFile(
                    $file->getRealPath(),
                    $file->getMimeType(),
                    $file->getClientOriginalName()
                )
            ];
    
            curl_setopt_array($curl, [
                CURLOPT_URL => "https://graph.facebook.com/v23.0/{$phoneNumberId}/media",
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_POST => true,
                CURLOPT_HTTPHEADER => [
                    'Authorization: Bearer ' . $accessToken,
                ],
                CURLOPT_POSTFIELDS => $postFields,
                CURLOPT_TIMEOUT => 60,
            ]);
    
            $response = curl_exec($curl);
            $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
            $curlError = curl_error($curl);
            curl_close($curl);
    
            if ($curlError) {
                throw new \Exception('cURL error: ' . $curlError);
            }
    
            $responseData = json_decode($response, true);
    
            if ($httpCode === 200 && isset($responseData['id'])) {
                return [
                    'success' => true,
                    'media_id' => $responseData['id']
                ];
            }
    
            return [
                'success' => false,
                'error' => $responseData['error']['message'] ?? 'Failed to upload media'
            ];
    
        } catch (\Exception $e) {
            Log::error('Error uploading media to WhatsApp', [
                'error' => $e->getMessage()
            ]);
    
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
   

    public function canSendCustomTextMessage(Contact $contact): bool
    {
        // Check if contact has sent us a message in the last 24 hours
        $lastIncomingMessage = $contact->messageLogs()
            ->where('type', MessageLog::TYPE_WHATSAPP)
            ->where('direction', 'incoming')
            ->where('to', $contact->phone_no)
            ->where('created_at', '>=', now()->subHours(24))
            ->orderBy('created_at', 'desc')
            ->first();
        
        return $lastIncomingMessage !== null; // Returns false if no records found
    }

}
