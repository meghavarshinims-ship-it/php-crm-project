<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Tenant\Contact;
use App\Services\EmailReplyService;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

class GmailWebhookController extends Controller
{
    protected EmailReplyService $emailReplyService;

    public function __construct(EmailReplyService $emailReplyService)
    {
        $this->emailReplyService = $emailReplyService;
    }

    /**
     * Handle Gmail push notifications for specific tenant and employee
     */
    public function handleGmailWebhook(Request $request, $tenantId, $employeeId = null): JsonResponse
    {
        try {



            // Find and configure tenant database
            $company = Company::on('mysql')->where('identifier', $tenantId)->first();
            Log::info('Gmail webhook received', [
                'tenant_id' => $tenantId,
                'employee_id' => $employeeId,
                'payload' => $request->all(),
                'company' => $company
            ]);

            if (!$company) {

                return response()->json(['message' => 'Tenant not found'], 404);
            }

            // Configure tenant database connection
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            // Verify database connection works
            try {
                DB::connection('tenant')->getPdo();
            } catch (\Exception $e) {
                Log::error('Failed to connect to tenant database', [
                    'tenant_id' => $tenantId,
                    'database' => $company->database_name,
                    'error' => $e->getMessage()
                ]);
                return response()->json(['error' => 'Database connection failed'], 500);
            }

            // Decode the Pub/Sub message
            $payload = $request->getContent();

            $decodedMessage = json_decode($payload, true);



            if (isset($decodedMessage['message']['data'])) {
                $messageData = json_decode(base64_decode($decodedMessage['message']['data']), true);

                if (isset($messageData['emailAddress']) && isset($messageData['historyId'])) {


                    // If no employee ID provided, try to find it by email address
                    if (!$employeeId) {
                        $employeeId = $this->findEmployeeByEmail($messageData['emailAddress']);
                    }

                    $this->processGmailHistoryChange(
                        $messageData['emailAddress'],
                        $messageData['historyId'],
                        $employeeId,
                        $decodedMessage['subscription']
                    );
                }
            }

            return response()->json(['status' => 'success'], 200);
        } catch (\Exception $e) {
            Log::error('Error processing Gmail webhook', [
                'tenant_id' => $tenantId,
                'employee_id' => $employeeId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json(['error' => 'Internal server error'], 500);
        }
    }

    /**
     * Find employee ID by Gmail email address
     */
    private function findEmployeeByEmail(string $emailAddress): ?int
    {
        try {
            // Look for Gmail integration with this email address
            $integrations = Integration::on('tenant')
                ->where('provider', 'like', 'gmail')
                ->where('key', 'email')
                ->where('value', $emailAddress)
                ->get();

            if ($integrations->count() > 0) {
                $employeeId = $integrations->first()->master_id;

                return $employeeId;
            }

            // Fallback: try to find any Gmail integration and match by getting user profile
            $accessTokenIntegrations = Integration::on('tenant')
                //->where('provider', Integration::PROVIDER_GMAIL)
                ->where('value', $emailAddress)
                ->where('key', 'access_token')
                ->whereNotNull('master_id')
                ->get();

            foreach ($accessTokenIntegrations as $integration) {
                $profileEmail = $this->getGmailProfileEmail($integration->value);
                if ($profileEmail === $emailAddress) {

                    return $integration->master_id;
                }
            }


            return null;
        } catch (\Exception $e) {
            Log::error('Error finding employee by email', [
                'email' => $emailAddress,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Get Gmail profile email using access token
     */
    private function getGmailProfileEmail(string $accessToken): ?string
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            if ($response->successful()) {
                $profile = $response->json();
                return $profile['emailAddress'] ?? null;
            }

            return null;
        } catch (\Exception $e) {
            Log::error('Error getting Gmail profile email', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Process Gmail history changes to detect replies for specific employee
     */
    private function processGmailHistoryChange(string $emailAddress, string $historyId, $employeeId = null, $subscription = null): void
    {
        Log::info('Entering processGmailHistoryChange', [
            'email' => $emailAddress,
            'history_id' => $historyId,
            'employee_id' => $employeeId
        ]);

        try {
            $accessToken = $this->getEmployeeIntegrationValue('access_token', $employeeId, $subscription);
            $lastHistoryId = $this->getEmployeeIntegrationValue('history_id', $employeeId, $subscription);

            Log::info('Initial integration values', [
                'has_access_token' => !empty($accessToken),
                'last_history_id' => $lastHistoryId
            ]);

            if (!$accessToken) {
                Log::warning('No access token found for employee', ['employee_id' => $employeeId]);
                // Try to find any Gmail integration if no specific employee
                if (!$employeeId) {
                    Log::info('Attempting fallback access token search');
                    $accessToken = $this->getEmployeeIntegrationValue('access_token', null, $subscription);
                    if (!$accessToken) {
                        Log::error('No fallback access token found');
                        return;
                    }
                } else {
                    return;
                }
            }

            // Check if token is expired and refresh if needed
            if ($this->isTokenExpired($employeeId, $subscription)) {
                Log::info('Access token expired, attempting refresh', ['employee_id' => $employeeId]);
                $refreshResult = $this->refreshToken($employeeId, $subscription);
                if (!$refreshResult) {
                    Log::error('Token refresh failed', ['employee_id' => $employeeId]);
                    return;
                }
                $accessToken = $this->getEmployeeIntegrationValue('access_token', $employeeId, $subscription);
                Log::info('Token refreshed successfully');
            }

            // First, get the current profile to get a valid history ID
            Log::info('Fetching Gmail profile to get current history ID');
            $profileResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            if (!$profileResponse->successful()) {
                Log::error('Failed to fetch Gmail profile', [
                    'status' => $profileResponse->status(),
                    'error' => $profileResponse->body()
                ]);
                return;
            }

            $profileData = $profileResponse->json();
            $currentHistoryId = $profileData['historyId'];

            // Use the stored history ID if available, otherwise use current - 100 for safety
            $startHistoryId = $lastHistoryId ?: (string)((int)$currentHistoryId - 100);

            Log::info('Fetching Gmail history', [
                'start_history_id' => $startHistoryId,
                'current_history_id' => $currentHistoryId
            ]);

            // Get history changes
            $historyResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/history', [
                'startHistoryId' => $startHistoryId,
                'historyTypes' => 'messageAdded'
            ]);



            if ($historyResponse->successful()) {
                $historyData = $historyResponse->json();



                if (isset($historyData['history'])) {
                    Log::info('Gmail history items found', ['count' => count($historyData['history'])]);
                    foreach ($historyData['history'] as $historyItem) {
                        if (isset($historyItem['messagesAdded'])) {
                            Log::info('Messages added in history item', ['count' => count($historyItem['messagesAdded'])]);
                            foreach ($historyItem['messagesAdded'] as $messageAdded) {
                                Log::info('Processing New Message from History', [
                                    'message_id' => $messageAdded['message']['id'],
                                    'employee_id' => $employeeId
                                ]);
                                $this->processNewMessage($accessToken, $messageAdded['message']['id'], $employeeId);
                            }
                        }
                    }
                } else {
                    Log::info('No history items found in response');
                }

                // Update last processed history ID to current for this employee
                $this->setEmployeeIntegrationValue('history_id', $currentHistoryId, $employeeId, $subscription);
            } else {
                $errorData = $historyResponse->json();
                Log::error('Gmail history request failed', [
                    'status' => $historyResponse->status() ?? 'unknown',
                    'error' => $errorData
                ]);

                // If history ID is too old, reset to current and try a simple message list
                if (isset($errorData['error']['code']) && $errorData['error']['code'] == 404) {
                    Log::warning('History ID too old or 404 error, falling back to fetchRecentMessages', [
                        'employee_id' => $employeeId
                    ]);
                    $this->fetchRecentMessages($accessToken, $employeeId);
                    $this->setEmployeeIntegrationValue('history_id', $currentHistoryId, $employeeId, $subscription);
                }
            }
        } catch (\Exception $e) {
            Log::error('Error processing Gmail history change', [
                'email' => $emailAddress,
                'history_id' => $historyId,
                'employee_id' => $employeeId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Helper method to get integration value for specific employee
     */
    private function getEmployeeIntegrationValue(string $key, $employeeId = null, $subscription = null): ?string
    {
        try {
            //  Log::error('Subscription Id', [
            //     $subscription
            // ]);
            if ($employeeId) {
                $integration = Integration::on('tenant')
                    ->where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->where('master_id', $employeeId)
                    ->first();

                return $integration ? $integration->value : null;
            } else {
                // Fallback to old method without master_id or any Gmail integration
                $integration = Integration::on('tenant')
                    ->where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->orderBy('updated_at', 'desc')
                    ->first();



                return $integration ? $integration->value : null;
            }
        } catch (\Exception $e) {
            Log::error('Error getting employee integration value', [
                'key' => $key,
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Helper method to set integration value for specific employee
     */
    private function setEmployeeIntegrationValue(string $key, string $value, $employeeId = null, $subscription = null): void
    {
        try {

            // $provider = Integration::on('tenant')->where('value','like','%'.$subscription.'%')->where('provider','like','%gmail%')->first();
            // $provider = $provider->provider;

            if ($employeeId) {
                Integration::on('tenant')->updateOrCreate(
                    [
                        'provider' => Integration::PROVIDER_GMAIL,
                        'key' => $key,
                        'master_id' => $employeeId
                    ],
                    [
                        'value' => $value,
                        'updated_at' => now()
                    ]
                );
            } else {
                // Fallback to old method without master_id
                Integration::on('tenant')->updateOrCreate(
                    [
                        'provider' => Integration::PROVIDER_GMAIL,
                        'key' => $key,
                        'master_id' => null
                    ],
                    [
                        'value' => $value,
                        'updated_at' => now()
                    ]
                );
            }
        } catch (\Exception $e) {
            Log::error('Error setting employee integration value', [
                'key' => $key,
                'value' => substr($value, 0, 50) . '...',
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Fetch recent messages when history API fails
     */
    private function fetchRecentMessages(string $accessToken, $employeeId = null): void
    {
        try {


            $messagesResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/messages', [
                'labelIds' => 'INBOX',
                'maxResults' => 10,
            ]);

            if ($messagesResponse->successful()) {
                $messagesData = $messagesResponse->json();



                if (isset($messagesData['messages'])) {
                    foreach ($messagesData['messages'] as $message) {

                        $this->processNewMessage($accessToken, $message['id'], $employeeId);
                    }
                }
            } else {
            }
        } catch (\Exception $e) {
            Log::error('Error fetching recent messages', [
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Process new message to check if it's a reply to our sent emails
     */
    private function setIntegrationValue(string $key, string $value, $employeeId = null, $email_add): void
    {
        try {

            $provider = Integration::on('tenant')->where('connected_account', $email_add)->where('provider', 'like', '%gmail%')->first();
            $provider = $provider->provider;

            if ($employeeId) {

                Integration::on('tenant')->updateOrCreate(
                    [
                        'provider' => $provider,
                        'key' => $key,
                        'master_id' => $employeeId
                    ],
                    [
                        'value' => $value,
                        'updated_at' => now()
                    ]
                );
            } else {
                // Fallback to old method without master_id
                Integration::on('tenant')->updateOrCreate(
                    [
                        'provider' => $provider,
                        'key' => $key,
                        'master_id' => null
                    ],
                    [
                        'value' => $value,
                        'updated_at' => now()
                    ]
                );
            }
        } catch (\Exception $e) {
            Log::error('Error setting employee integration value', [
                'key' => $key,
                'value' => substr($value, 0, 50) . '...',
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);
        }
    }
    private function processNewMessage(string $accessToken, string $messageId, $employeeId = null): void
    {
        try {

            $messageResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}");

            if (!$messageResponse->successful()) {

                return;
            }

            $message = $messageResponse->json();
            $headers = $message['payload']['headers'] ?? [];

            $subject = '';
            $from = '';
            $to = '';
            $inReplyTo = '';
            $references = '';
            $threadId = $message['threadId'] ?? '';

            foreach ($headers as $header) {
                switch ($header['name']) {
                    case 'Subject':
                        $subject = $header['value'];
                        break;
                    case 'From':
                        $from = $header['value'];
                        break;
                    case 'To':
                        $to = $this->extractEmail($header['value']);
                        // $to = $header['value'];
                        $this->setIntegrationValue('access_token', $accessToken, $employeeId, $to);
                        break;
                    case 'In-Reply-To':
                        $inReplyTo = $header['value'];
                        break;
                    case 'References':
                        $references = $header['value'];
                        break;
                    case 'Message-ID':
                        $messageIdHeader = $header['value'];
                        break;
                }
            }



            // Check if this is a reply to our sent email (employee-specific)
            $isReply = $this->isReplyToSentEmail($subject, $inReplyTo, $references, $threadId, $employeeId);
            Log::info('isReply', [$isReply]);

            if ($isReply) {

                $body = $this->extractMessageBody($message['payload']);

                $body = $this->cleanEmailBody($body);

                // Extract attachments from the message
                $attachments = $this->extractAttachments($message['payload'], $accessToken, $messageId);


                // Store the reply in database
                $this->storeEmailReply([
                    'gmail_message_header_id' => $messageIdHeader,
                    'message_id' => $messageId,
                    'thread_id' => $threadId,
                    'subject' => $subject,
                    'from' => $from,
                    'to' => $to,
                    'body' => $body,
                    'in_reply_to' => $inReplyTo,
                    'references' => $references,
                    'received_at' => now(),
                    'employee_id' => $employeeId,
                    'attachments' => $attachments,
                    'connected_email' => $to
                ]);
            } else {
            }
        } catch (\Exception $e) {
            Log::error('Error processing new Gmail message', [
                'employee_id' => $employeeId,
                'message_id' => $messageId,
                'error' => $e->getMessage()
            ]);
        }
    }

    private function cleanEmailBody($body)
    {
        // Remove duplicate email addresses in angle brackets after "From:"
        $body = preg_replace('/(<b>From:<\/b>\s+)([^\s<]+@[^\s<]+)\s*&lt;\2&gt;/i', '$1$2', $body);

        // Also handle regular angle brackets (non-HTML encoded) if present
        $body = preg_replace('/(<b>From:<\/b>\s+)([^\s<]+@[^\s<]+)\s*<\2>/i', '$1$2', $body);

        return $body;
    }

    private function extractEmail(string $value): string
    {
        // Match email inside <>
        if (preg_match('/<([^>]+)>/', $value, $matches)) {
            return trim($matches[1]);
        }

        // If no <> found, clean and validate directly
        $value = trim($value);

        return filter_var($value, FILTER_VALIDATE_EMAIL) ? $value : '';
    }

    /**
     * Extract attachments from Gmail message payload
     */
    private function extractAttachments(array $payload, string $accessToken, string $messageId): array
    {
        $attachments = [];

        try {


            // Check for attachments in the main payload
            if (isset($payload['body']['attachmentId']) && !empty($payload['filename'])) {

                $attachment = $this->processAttachment($payload, $accessToken, $messageId);
                if ($attachment) {
                    $attachments[] = $attachment;
                }
            }

            // Check for attachments in parts
            if (isset($payload['parts'])) {


                $partAttachments = $this->extractAttachmentsFromParts($payload['parts'], $accessToken, $messageId);
                $attachments = array_merge($attachments, $partAttachments);
            }



            return $attachments;
        } catch (\Exception $e) {
            Log::error('Error extracting attachments', [
                'message_id' => $messageId,
                'error' => $e->getMessage()
            ]);
            return [];
        }
    }

    /**
     * Recursively extract attachments from message parts
     */
    private function extractAttachmentsFromParts(array $parts, string $accessToken, string $messageId): array
    {
        $attachments = [];

        foreach ($parts as $index => $part) {


            // Check if this part has an attachment
            if (isset($part['body']['attachmentId']) && !empty($part['filename'])) {


                $attachment = $this->processAttachment($part, $accessToken, $messageId);
                if ($attachment) {
                    $attachments[] = $attachment;
                }
            }

            // Recursively check nested parts
            if (isset($part['parts'])) {

                $nestedAttachments = $this->extractAttachmentsFromParts($part['parts'], $accessToken, $messageId);
                $attachments = array_merge($attachments, $nestedAttachments);
            }
        }

        return $attachments;
    }

    /**
     * Process individual attachment
     */
    private function processAttachment(array $part, string $accessToken, string $messageId): ?array
    {
        try {
            $attachmentId = $part['body']['attachmentId'] ?? null;
            $filename = $part['filename'] ?? 'unnamed_attachment';
            $mimeType = $part['mimeType'] ?? 'application/octet-stream';
            $size = $part['body']['size'] ?? 0;

            if (!$attachmentId || empty($filename)) {

                return null;
            }


            // Fetch attachment data from Gmail API
            $attachmentResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}/attachments/{$attachmentId}");

            if (!$attachmentResponse->successful()) {

                return null;
            }

            $attachmentData = $attachmentResponse->json();
            $data = $attachmentData['data'] ?? null;

            if (!$data) {

                return null;
            }

            // Decode the base64 attachment data
            $decodedData = base64_decode(str_replace(['-', '_'], ['+', '/'], $data));

            // Generate unique filename to avoid conflicts
            $fileExtension = pathinfo($filename, PATHINFO_EXTENSION);
            $baseName = pathinfo($filename, PATHINFO_FILENAME);
            $uniqueFilename = $baseName . '_' . uniqid() . '.' . $fileExtension;



            return [
                'original_filename' => $filename,
                'stored_filename' => $uniqueFilename,
                'mime_type' => $mimeType,
                'size' => strlen($decodedData),
                'attachment_id' => $attachmentId,
                'decoded_data' => $decodedData // Include decoded data for addMedia
            ];
        } catch (\Exception $e) {
            Log::error('Error processing attachment', [
                'message_id' => $messageId,
                'attachment_id' => $attachmentId ?? 'unknown',
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Check if message is a reply to our sent email (employee-specific)
     */
    private function isReplyToSentEmail(string $subject, string $inReplyTo, string $references, string $threadId, $employeeId = null): bool
    {
        try {

            $query = \App\Models\Tenant\EmailLog::on('tenant')->where('email_type', 'sent');

            if ($employeeId) {
                //$query->where('agent_id', $employeeId);
            }



            // Method 3: Check if subject indicates a reply and we have the original
            if (preg_match('/^(Re:|RE:)/i', $subject)) {
                $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);



                $sentEmail = $query->where('subject', $cleanSubject)->first();
                if ($sentEmail) {

                    return true;
                } else {
                }
            }

            return false;
        } catch (\Exception $e) {
            Log::error('Error checking if message is reply', [
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);
            return false;
        }
    }

    /**
     * Extract message body from Gmail payload
     */
    private function extractMessageBody(array $payload): string
    {
        try {


            // If there's direct body data (simple single-part message)
            if (isset($payload['body']['data']) && !empty($payload['body']['data'])) {
                $body = base64_decode(str_replace(['-', '_'], ['+', '/'], $payload['body']['data']));

                return $body;
            }

            // If there are parts (multipart message, possibly with attachments)
            if (isset($payload['parts'])) {

                return $this->extractBodyFromParts($payload['parts']);
            }


            return '';
        } catch (\Exception $e) {
            Log::error('Error extracting message body', [
                'error' => $e->getMessage()
            ]);
            return '';
        }
    }

    /**
     * Recursively extract body from message parts
     */
    private function extractBodyFromParts(array $parts): string
    {
        $htmlBody = '';
        $textBody = '';

        foreach ($parts as $index => $part) {
            $mimeType = $part['mimeType'] ?? '';
            $filename = $part['filename'] ?? '';


            // Skip attachments (parts with filenames)
            if (!empty($filename)) {

                continue;
            }

            // Extract text content from non-attachment parts
            if (isset($part['body']['data']) && !empty($part['body']['data'])) {
                $bodyContent = base64_decode(str_replace(['-', '_'], ['+', '/'], $part['body']['data']));

                if ($mimeType === 'text/html') {
                    $htmlBody = $bodyContent;
                } elseif ($mimeType === 'text/plain') {
                    $textBody = $bodyContent;
                }
            }

            // Recursively check nested parts (for complex multipart structures)
            if (isset($part['parts'])) {


                $nestedBody = $this->extractBodyFromParts($part['parts']);
                if (!empty($nestedBody)) {
                    // If we haven't found a body yet, use the nested body
                    if (empty($htmlBody) && empty($textBody)) {

                        return $nestedBody;
                    }
                }
            }
        }

        // Prefer HTML body over text body (more formatting preserved)
        if (!empty($htmlBody)) {

            return $htmlBody;
        }

        if (!empty($textBody)) {

            return $textBody;
        }

        return '';
    }

    /**
     * Store email reply in database
     */
    private function storeEmailReply(array $replyData): void
    {
        try {


            // Find the original sent email by thread_id, message_id, or subject
            $originalEmail = $this->findOriginalEmail(
                $replyData['thread_id'],
                $replyData['in_reply_to'],
                $replyData['subject'],
                $replyData['employee_id'] ?? null
            );

            // Extract sender email from "Name <email@domain.com>" format
            $fromEmail = $this->extractEmailAddress($replyData['from']);


            // Find or create contact
            $contact = $this->findOrCreateContact($fromEmail, $replyData['from']);


            Log::info('email log reply details', [$replyData]);




            // Store the reply in email_logs table
            $emailLog = \App\Models\Tenant\EmailLog::on('tenant')->create([
                'gmail_message_header_id' => $replyData['gmail_message_header_id'],
                'parent_id' => $originalEmail ? $originalEmail->id : null,
                'agent_id' => $replyData['employee_id'] ?? ($originalEmail ? $originalEmail->agent_id : null),
                'to_email' => $replyData['to'],
                'subject' => $replyData['subject'],
                'body' => $replyData['body'],
                'contact_id' => $contact->id,
                'message_id' => $replyData['message_id'],
                'thread_id' => $replyData['thread_id'],
                'in_reply_to' => $replyData['in_reply_to'],
                'references' => $replyData['references'],
                'email_type' => 'reply',
                'provider' => 'gmail',
                'status' => 'received',
                'received_at' => $replyData['received_at'],
                'sent_at' => $replyData['received_at'], // For consistency
                'is_read' => false,
                'connected_email' => $replyData['connected_email']
            ]);

            $parent = \App\Models\Tenant\EmailLog::on('tenant')->where('thread_id', $replyData['thread_id'])->first();
            try {
                Log::info("Outlook webhook: triggering processAiReply", [
                    'parentId'   => $parent?->id,    // SENT email - used to find scheduled step
                    'incomingId' => $emailLog->id,   // RECEIVED email - used for body/keyword matching
                ]);
                app(\App\Services\EmailSequenceService::class)->processAiReply($parent?->id, $emailLog->id);
            } catch (\Exception $e) {
                Log::error("Sequence trigger failed in Outlook webhook: " . $e->getMessage());
            }



            // ⚡ TRIGGER SEQUENCE REPLY LOGIC (Keyword-based auto-reply)
            try {
                Log::info("Gmail webhook: triggering processAiReply", [
                    'parentId'   => $originalEmail?->id,  // SENT email - used to find scheduled step
                    'incomingId' => $emailLog->id,         // RECEIVED email - used for body/keyword matching
                ]);
                app(\App\Services\EmailSequenceService::class)->processAiReply($originalEmail?->id, $emailLog->id);
            } catch (\Exception $e) {
                Log::error("Sequence trigger failed in Gmail webhook: " . $e->getMessage());
            }

            // Store attachments using addMedia
            if (!empty($replyData['attachments'])) {
                $this->storeEmailAttachmentsWithAddMedia($emailLog, $replyData['attachments']);
            } else {
            }

            // Mark original email as having replies if found
            if ($originalEmail) {
                $originalEmail->update(['is_read' => false]); // Mark as unread to notify agent
            }

            // Create in-app notification for agent about incoming email reply
            try {
                $agent = $contact->agent ?? null;
                $contactName = trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? ''));
                if ($contactName === '') {
                    $contactName = $contact->email ?? $contact->phone_no ?? $fromEmail;
                }

                $preview = \Illuminate\Support\Str::limit(strip_tags($replyData['body'] ?? ''), 80);
                $attachmentsCount = count($replyData['attachments'] ?? []);

                // Title remains unchanged (contact name is used in frontend directly)
                $title = "Email received from {$contactName}";

                // Description: show message preview or attachment info only
                if (!empty($preview)) {
                    $description = $preview;
                } elseif ($attachmentsCount > 0) {
                    $description = "ðŸ“Ž {$attachmentsCount} attachment" . ($attachmentsCount > 1 ? 's' : '');
                } else {
                    $description = "New email received";
                }

                \App\Models\Tenant\Notification::on('tenant')->create([
                    'title' => $title,
                    'description' => $description,
                    'related_model' => 'EmailLog',
                    'related_model_id' => $emailLog->id,
                    'type' => 'in_app',
                    'created_by_user_id' => null,
                    'assigned_to_user_id' => $agent?->id ?? $emailLog->agent_id,
                    'is_read' => false,
                    'is_email_sent' => false,
                    'is_active' => true,
                ]);
            } catch (\Exception $e) {
                Log::error('Failed to create notification for email reply', [
                    'error' => $e->getMessage(),
                    'email_log_id' => $emailLog->id ?? null,
                    'contact_id' => $contact->id
                ]);
            }
        } catch (\Exception $e) {
            // Log::error('Error storing email reply in database', [
            //     'employee_id' => $replyData['employee_id'] ?? null,
            //     'message_id' => $replyData['message_id'],
            //     'error' => $e->getMessage(),
            //     'trace' => $e->getTraceAsString()
            // ]);
        }
    }

    /**
     * Store email attachments using addMedia directly from Gmail data
     */
    private function storeEmailAttachmentsWithAddMedia(\App\Models\Tenant\EmailLog $emailLog, array $attachments): void
    {
        try {


            foreach ($attachments as $index => $attachment) {


                // Create temporary file directly from decoded data
                $tempFilePath = $this->createTempFileFromGmailData($attachment);

                if ($tempFilePath) {
                    // Use addMedia just like in EmailLog::createFromRequest
                    $emailLog->addMedia($tempFilePath)
                        ->usingName(pathinfo($attachment['original_filename'], PATHINFO_FILENAME))
                        ->usingFileName($attachment['stored_filename'])
                        ->withCustomProperties([
                            'gmail_attachment_id' => $attachment['attachment_id'],
                            'original_filename' => $attachment['original_filename'],
                            'gmail_message_id' => $emailLog->message_id
                        ])
                        ->toMediaCollection('attachments');

                    // Clean up temp file
                    if (file_exists($tempFilePath)) {
                        unlink($tempFilePath);
                    }
                } else {
                }
            }
        } catch (\Exception $e) {
            Log::error('Error storing email attachments with addMedia', [
                'email_log_id' => $emailLog->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Create temporary file directly from Gmail attachment data
     */
    private function createTempFileFromGmailData(array $attachment): ?string
    {
        try {
            // We already have the decoded data in our attachment array
            if (!isset($attachment['decoded_data'])) {
                Log::error('No decoded data in attachment array', [
                    'filename' => $attachment['original_filename'],
                    'available_keys' => array_keys($attachment)
                ]);
                return null;
            }

            // Create temporary file
            $tempDir = sys_get_temp_dir();
            $tempFilePath = $tempDir . '/' . uniqid('gmail_attachment_') . '_' . $attachment['stored_filename'];

            if (file_put_contents($tempFilePath, $attachment['decoded_data']) === false) {
                Log::error('Failed to create temporary file', [
                    'temp_path' => $tempFilePath,
                    'filename' => $attachment['original_filename']
                ]);
                return null;
            }



            return $tempFilePath;
        } catch (\Exception $e) {
            Log::error('Error creating temporary file from Gmail data', [
                'filename' => $attachment['original_filename'] ?? 'unknown',
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Find the original sent email (employee-specific)
     */
    private function findOriginalEmail(?string $threadId, ?string $inReplyTo, string $subject, $employeeId = null): ?\App\Models\Tenant\EmailLog
    {
        try {

            $query = \App\Models\Tenant\EmailLog::on('tenant')->where('email_type', 'sent');

            // Add employee filter if available
            if ($employeeId) {
                //$query->where('agent_id', $employeeId);
            }



            // Method 1: Find by thread ID
            if ($threadId) {
                $originalEmail = $query->where('thread_id', $threadId)->first();
                if ($originalEmail) {

                    return $originalEmail;
                }
            }

            // Method 2: Find by In-Reply-To header
            if ($inReplyTo) {
                $cleanInReplyTo = trim($inReplyTo, '<>');
                $originalEmail = $query->where('message_id', $cleanInReplyTo)->first();
                if ($originalEmail) {

                    return $originalEmail;
                }
            }

            // Method 3: EXACT SAME LOGIC AS isReplyToSentEmail - Check if subject indicates a reply
            if (preg_match('/^(Re:|RE:)/i', $subject)) {
                $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);


                // Create fresh query for subject matching - SAME AS isReplyToSentEmail
                $subjectQuery = \App\Models\Tenant\EmailLog::on('tenant')->where('email_type', 'sent');
                $originalEmail = $subjectQuery->where('subject', $cleanSubject)->first();

                if ($originalEmail) {

                    return $originalEmail;
                } else {
                    // Debug: Let's see what subjects we DO have
                    $allSentEmails = \App\Models\Tenant\EmailLog::on('tenant')
                        ->where('email_type', 'sent')
                        ->pluck('subject', 'id')
                        ->toArray();
                }
            }


            return null;
        } catch (\Exception $e) {
            Log::error('Error finding original email', [
                'employee_id' => $employeeId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return null;
        }
    }

    /**
     * Extract email address from "Name <email@domain.com>" format
     */
    private function extractEmailAddress(string $fromField): string
    {
        // Handle "Name <email@domain.com>" format
        if (preg_match('/<([^>]+)>/', $fromField, $matches)) {
            return trim($matches[1]);
        }

        // Handle "email@domain.com" format (no angle brackets)
        if (filter_var(trim($fromField), FILTER_VALIDATE_EMAIL)) {
            return trim($fromField);
        }

        // Handle "Name email@domain.com" format (space separated)
        if (preg_match('/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/', $fromField, $matches)) {
            return trim($matches[1]);
        }

        // If no email found, return the original string
        return trim($fromField);
    }

    /**
     * Find or create contact based on email
     */
    private function findOrCreateContact(string $email, string $fullName): \App\Models\Tenant\Contact
    {
        $contact = \App\Models\Tenant\Contact::on('tenant')->where('email', $email)->first();

        if (!$contact) {
            // Extract name from "Full Name <email@domain.com>" format
            $name = trim(preg_replace('/<[^>]+>/', '', $fullName));
            if (empty($name)) {
                $name = explode('@', $email)[0]; // Use part before @ as name
            }

            $contact = \App\Models\Tenant\Contact::on('tenant')->create([
                'name' => $name,
                'email' => $email,
                'source' => 'gmail_reply'
            ]);
        } else {
        }

        return $contact;
    }

    /**
     * Check if token is expired for specific employee
     */
    private function isTokenExpired($employeeId = null, $subscription = null): bool
    {
        $expiresAt = $this->getEmployeeIntegrationValue('expires_at', $employeeId, $subscription);
        if (!$expiresAt) {
            return true;
        }
        return now()->isAfter(\Carbon\Carbon::parse($expiresAt));
    }

    /**
     * Refresh Gmail token for specific employee
     */
    private function refreshToken($employeeId = null, $subscription = null): bool
    {
        try {
            $refreshToken = $this->getEmployeeIntegrationValue('refresh_token', $employeeId, $subscription);
            if (!$refreshToken) {

                return false;
            }

            $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'client_id' => config('services.google_email.client_id'),
                'client_secret' => config('services.google_email.client_secret'),
                'refresh_token' => $refreshToken,
                'grant_type' => 'refresh_token'
            ]);

            if ($response->successful()) {
                $data = $response->json();
                $this->setEmployeeIntegrationValue('access_token', $data['access_token'], $employeeId, $subscription);
                $this->setEmployeeIntegrationValue('expires_at', now()->addSeconds((int)$data['expires_in'])->toDateTimeString(), $employeeId, $subscription);


                return true;
            }


            return false;
        } catch (\Exception $e) {
            Log::error('Failed to refresh Gmail token', [
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);
            return false;
        }
    }
}
