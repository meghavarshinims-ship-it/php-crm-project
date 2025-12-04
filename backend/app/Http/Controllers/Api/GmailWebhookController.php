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
            Log::info('Gmail webhook received', [
                'tenant_id' => $tenantId,
                'employee_id' => $employeeId,
                'url' => $request->fullUrl()
            ]);

            // Find and configure tenant database
            $company = Company::on('mysql')->where('identifier', $tenantId)->first();

            if (!$company) {
                Log::error('Tenant not found for Gmail webhook', [
                    'tenant_id' => $tenantId,
                    'employee_id' => $employeeId
                ]);
                return response()->json(['message' => 'Tenant not found'], 404);
            }

            // Configure tenant database connection
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            // Verify database connection works
            try {
                DB::connection('tenant')->getPdo();
                Log::info('Tenant database connected successfully', [
                    'tenant_id' => $tenantId,
                    'database' => $company->database_name
                ]);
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

            // Log::info('Gmail webhook payload', [
            //     'tenant_id' => $tenantId,
            //     'employee_id' => $employeeId,
            //     'has_message' => isset($decodedMessage['message']),
            //     'has_data' => isset($decodedMessage['message']['data'])
            // ]);

            if (isset($decodedMessage['message']['data'])) {
                $messageData = json_decode(base64_decode($decodedMessage['message']['data']), true);

                // Log::info('Gmail webhook message data', [
                //     'tenant_id' => $tenantId,
                //     'employee_id' => $employeeId,
                //     'email_address' => $messageData['emailAddress'] ?? null,
                //     'history_id' => $messageData['historyId'] ?? null
                // ]);

                if (isset($messageData['emailAddress']) && isset($messageData['historyId'])) {
                    // If no employee ID provided, try to find it by email address
                    if (!$employeeId) {
                        $employeeId = $this->findEmployeeByEmail($messageData['emailAddress']);
                        // Log::info('Employee ID found by email lookup', [
                        //     'email' => $messageData['emailAddress'],
                        //     'found_employee_id' => $employeeId
                        // ]);
                    }

                    $this->processGmailHistoryChange(
                        $messageData['emailAddress'],
                        $messageData['historyId'],
                        $employeeId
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
                ->where('provider', Integration::PROVIDER_GMAIL)
                ->where('key', 'email')
                ->where('value', $emailAddress)
                ->get();

            if ($integrations->count() > 0) {
                $employeeId = $integrations->first()->master_id;
                // Log::info('Found employee by Gmail email', [
                //     'email' => $emailAddress,
                //     'employee_id' => $employeeId
                // ]);
                return $employeeId;
            }

            // Fallback: try to find any Gmail integration and match by getting user profile
            $accessTokenIntegrations = Integration::on('tenant')
                ->where('provider', Integration::PROVIDER_GMAIL)
                ->where('key', 'access_token')
                ->whereNotNull('master_id')
                ->get();

            foreach ($accessTokenIntegrations as $integration) {
                $profileEmail = $this->getGmailProfileEmail($integration->value);
                if ($profileEmail === $emailAddress) {
                    // Log::info('Found employee by profile email match', [
                    //     'email' => $emailAddress,
                    //     'employee_id' => $integration->master_id
                    // ]);
                    return $integration->master_id;
                }
            }

            Log::warning('No employee found for Gmail email', ['email' => $emailAddress]);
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
    private function processGmailHistoryChange(string $emailAddress, string $historyId, $employeeId = null): void
    {
        try {
            // Log::info('Processing Gmail history change', [
            //     'email' => $emailAddress,
            //     'history_id' => $historyId,
            //     'employee_id' => $employeeId
            // ]);

            // Get stored access token for this employee
            $accessToken = $this->getEmployeeIntegrationValue('access_token', $employeeId);
            $lastHistoryId = $this->getEmployeeIntegrationValue('history_id', $employeeId);

            if (!$accessToken) {
                Log::error('No Gmail access token found', [
                    'employee_id' => $employeeId,
                    'email' => $emailAddress
                ]);

                // Try to find any Gmail integration if no specific employee
                if (!$employeeId) {
                    // Log::info('Trying to find any Gmail integration as fallback');
                    $accessToken = $this->getEmployeeIntegrationValue('access_token', null);
                    if (!$accessToken) {
                        Log::error('No Gmail integration found at all');
                        return;
                    }
                } else {
                    return;
                }
            }

            // Check if token is expired and refresh if needed
            if ($this->isTokenExpired($employeeId)) {
                // Log::info('Token expired, attempting refresh', ['employee_id' => $employeeId]);
                $refreshResult = $this->refreshToken($employeeId);
                if (!$refreshResult) {
                    Log::error('Failed to refresh Gmail token', ['employee_id' => $employeeId]);
                    return;
                }
                $accessToken = $this->getEmployeeIntegrationValue('access_token', $employeeId);
            }

            // First, get the current profile to get a valid history ID
            $profileResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            if (!$profileResponse->successful()) {
                Log::error('Failed to get Gmail profile', [
                    'employee_id' => $employeeId,
                    'status' => $profileResponse->status(),
                    'response' => $profileResponse->json()
                ]);
                return;
            }

            $profileData = $profileResponse->json();
            $currentHistoryId = $profileData['historyId'];

            // Log::info('Gmail profile data', [
            //     'employee_id' => $employeeId,
            //     'current_history_id' => $currentHistoryId,
            //     'webhook_history_id' => $historyId,
            //     'stored_history_id' => $lastHistoryId
            // ]);

            // Use the stored history ID if available, otherwise use current - 100 for safety
            $startHistoryId = $lastHistoryId ?: (string)((int)$currentHistoryId - 100);

            // Get history changes
            $historyResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/history', [
                'startHistoryId' => $startHistoryId,
                'historyTypes' => 'messageAdded'
            ]);

            // Log::info('History API request', [
            //     'employee_id' => $employeeId,
            //     'start_history_id' => $startHistoryId,
            //     'current_history_id' => $currentHistoryId,
            //     'status' => $historyResponse->status()
            // ]);

            if ($historyResponse->successful()) {
                $historyData = $historyResponse->json();

                // Log::info('History response received', [
                //     'employee_id' => $employeeId,
                //     'has_history' => isset($historyData['history']),
                //     'history_count' => count($historyData['history'] ?? []),
                //     'next_page_token' => $historyData['nextPageToken'] ?? null
                // ]);

                if (isset($historyData['history'])) {
                    foreach ($historyData['history'] as $historyItem) {
                        if (isset($historyItem['messagesAdded'])) {
                            foreach ($historyItem['messagesAdded'] as $messageAdded) {
                                // Log::info('Processing new message', [
                                //     'employee_id' => $employeeId,
                                //     'message_id' => $messageAdded['message']['id']
                                // ]);
                                Log::info('Process New Message', ['employee_id' => $employeeId]);
                                $this->processNewMessage($accessToken, $messageAdded['message']['id'], $employeeId);
                            }
                        }
                    }
                } else {
                    Log::info('No new messages found in history', ['employee_id' => $employeeId]);
                }

                // Update last processed history ID to current for this employee
                $this->setEmployeeIntegrationValue('history_id', $currentHistoryId, $employeeId);
            } else {
                $errorData = $historyResponse->json();
                Log::error('Gmail history API error', [
                    'employee_id' => $employeeId,
                    'status' => $historyResponse->status(),
                    'error' => $errorData,
                    'start_history_id' => $startHistoryId
                ]);

                // If history ID is too old, reset to current and try a simple message list
                if (isset($errorData['error']['code']) && $errorData['error']['code'] == 404) {
                    // Log::info('History ID too old, fetching recent messages instead', ['employee_id' => $employeeId]);
                    $this->fetchRecentMessages($accessToken, $employeeId);
                    $this->setEmployeeIntegrationValue('history_id', $currentHistoryId, $employeeId);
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
    private function getEmployeeIntegrationValue(string $key, $employeeId = null): ?string
    {
        try {
            if ($employeeId) {
                $integration = Integration::on('tenant')
                    ->where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->where('master_id', $employeeId)
                    ->first();

                // Log::info('Getting employee integration value', [
                //     'key' => $key,
                //     'employee_id' => $employeeId,
                //     'found' => $integration ? 'yes' : 'no'
                // ]);

                return $integration ? $integration->value : null;
            } else {
                // Fallback to old method without master_id or any Gmail integration
                $integration = Integration::on('tenant')
                    ->where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->orderBy('updated_at', 'desc')
                    ->first();

                // Log::info('Getting fallback integration value', [
                //     'key' => $key,
                //     'found' => $integration ? 'yes' : 'no',
                //     'master_id' => $integration ? $integration->master_id : null
                // ]);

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
    private function setEmployeeIntegrationValue(string $key, string $value, $employeeId = null): void
    {
        try {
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

            // Log::info('Set employee integration value', [
            //     'key' => $key,
            //     'employee_id' => $employeeId,
            //     'value_length' => strlen($value)
            // ]);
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
            // Log::info('Fetching recent messages from Gmail', ['employee_id' => $employeeId]);

            $messagesResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/messages', [
                'labelIds' => 'INBOX',
                'maxResults' => 10,
            ]);

            if ($messagesResponse->successful()) {
                $messagesData = $messagesResponse->json();

                // Log::info('Recent messages fetched', [
                //     'employee_id' => $employeeId,
                //     'message_count' => count($messagesData['messages'] ?? [])
                // ]);

                if (isset($messagesData['messages'])) {
                    foreach ($messagesData['messages'] as $message) {
                        // Log::info('Processing recent message', [
                        //     'employee_id' => $employeeId,
                        //     'message_id' => $message['id']
                        // ]);
                        $this->processNewMessage($accessToken, $message['id'], $employeeId);
                    }
                }
            } else {
                Log::error('Failed to fetch recent messages', [
                    'employee_id' => $employeeId,
                    'status' => $messagesResponse->status(),
                    'response' => $messagesResponse->json()
                ]);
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
    private function processNewMessage(string $accessToken, string $messageId, $employeeId = null): void
    {
        try {
            // Log::info('Fetching message details', [
            //     'employee_id' => $employeeId,
            //     'message_id' => $messageId
            // ]);

            $messageResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}");

            if (!$messageResponse->successful()) {
                Log::error('Failed to fetch message details', [
                    'employee_id' => $employeeId,
                    'message_id' => $messageId,
                    'status' => $messageResponse->status()
                ]);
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
                        $to = $header['value'];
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

            // Log::info('Message details extracted', [
            //     'employee_id' => $employeeId,
            //     'message_id' => $messageId,
            //     'subject' => $subject,
            //     'from' => $from,
            //     'thread_id' => $threadId,
            //     'in_reply_to' => $inReplyTo
            // ]);

            // Check if this is a reply to our sent email (employee-specific)
            $isReply = $this->isReplyToSentEmail($subject, $inReplyTo, $references, $threadId, $employeeId);
            Log::info('$messageIdHeader response', [$messageIdHeader]);
            if ($isReply) {
                // Log::info('Message identified as reply - storing in database', [
                //     'employee_id' => $employeeId,
                //     'message_id' => $messageId,
                //     'subject' => $subject
                // ]);

                // Extract email body
                $body = $this->extractMessageBody($message['payload']);

                // Extract attachments from the message
                $attachments = $this->extractAttachments($message['payload'], $accessToken, $messageId);

                // Log::info('Message content extracted', [
                //     'employee_id' => $employeeId,
                //     'message_id' => $messageId,
                //     'body_length' => strlen($body),
                //     'attachment_count' => count($attachments)
                // ]);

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
                    'attachments' => $attachments
                ]);

                // Log::info('Gmail reply stored successfully', [
                //     'employee_id' => $employeeId,
                //     'message_id' => $messageId,
                //     'subject' => $subject,
                //     'from' => $from,
                //     'body_length' => strlen($body),
                //     'attachment_count' => count($attachments)
                // ]);
            } else {
                // Log::info('Message is not a reply to sent email - skipping', [
                //     'employee_id' => $employeeId,
                //     'message_id' => $messageId,
                //     'subject' => $subject
                // ]);
            }
        } catch (\Exception $e) {
            Log::error('Error processing new Gmail message', [
                'employee_id' => $employeeId,
                'message_id' => $messageId,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Extract attachments from Gmail message payload
     */
    private function extractAttachments(array $payload, string $accessToken, string $messageId): array
    {
        $attachments = [];

        try {
            // Log::info('Starting attachment extraction', [
            //     'message_id' => $messageId,
            //     'has_payload' => !empty($payload)
            // ]);

            // Check for attachments in the main payload
            if (isset($payload['body']['attachmentId']) && !empty($payload['filename'])) {
                // Log::info('Found attachment in main payload', [
                //     'message_id' => $messageId,
                //     'attachment_id' => $payload['body']['attachmentId'],
                //     'filename' => $payload['filename']
                // ]);
                
                $attachment = $this->processAttachment($payload, $accessToken, $messageId);
                if ($attachment) {
                    $attachments[] = $attachment;
                }
            }

            // Check for attachments in parts
            if (isset($payload['parts'])) {
                // Log::info('Checking message parts for attachments', [
                //     'message_id' => $messageId,
                //     'part_count' => count($payload['parts'])
                // ]);
                
                $partAttachments = $this->extractAttachmentsFromParts($payload['parts'], $accessToken, $messageId);
                $attachments = array_merge($attachments, $partAttachments);
            }

            // Log::info('Attachment extraction completed', [
            //     'message_id' => $messageId,
            //     'total_attachments' => count($attachments)
            // ]);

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
            // Log::info('Checking part for attachment', [
            //     'message_id' => $messageId,
            //     'part_index' => $index,
            //     'mime_type' => $part['mimeType'] ?? 'unknown',
            //     'filename' => $part['filename'] ?? 'no filename',
            //     'has_attachment_id' => isset($part['body']['attachmentId'])
            // ]);

            // Check if this part has an attachment
            if (isset($part['body']['attachmentId']) && !empty($part['filename'])) {
                // Log::info('Found attachment in part', [
                //     'message_id' => $messageId,
                //     'part_index' => $index,
                //     'filename' => $part['filename'],
                //     'attachment_id' => $part['body']['attachmentId']
                // ]);
                
                $attachment = $this->processAttachment($part, $accessToken, $messageId);
                if ($attachment) {
                    $attachments[] = $attachment;
                }
            }

            // Recursively check nested parts
            if (isset($part['parts'])) {
                // Log::info('Checking nested parts', [
                //     'message_id' => $messageId,
                //     'parent_part_index' => $index,
                //     'nested_part_count' => count($part['parts'])
                // ]);
                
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
                Log::warning('Skipping attachment due to missing data', [
                    'message_id' => $messageId,
                    'has_attachment_id' => !empty($attachmentId),
                    'has_filename' => !empty($filename),
                    'filename' => $filename
                ]);
                return null;
            }

            // Log::info('Processing attachment', [
            //     'message_id' => $messageId,
            //     'attachment_id' => $attachmentId,
            //     'filename' => $filename,
            //     'mime_type' => $mimeType,
            //     'size' => $size
            // ]);

            // Fetch attachment data from Gmail API
            $attachmentResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}/attachments/{$attachmentId}");

            if (!$attachmentResponse->successful()) {
                Log::error('Failed to fetch attachment data', [
                    'message_id' => $messageId,
                    'attachment_id' => $attachmentId,
                    'status' => $attachmentResponse->status(),
                    'response' => $attachmentResponse->json()
                ]);
                return null;
            }

            $attachmentData = $attachmentResponse->json();
            $data = $attachmentData['data'] ?? null;

            if (!$data) {
                Log::error('No attachment data received', [
                    'message_id' => $messageId,
                    'attachment_id' => $attachmentId,
                    'response_keys' => array_keys($attachmentData)
                ]);
                return null;
            }

            // Decode the base64 attachment data
            $decodedData = base64_decode(str_replace(['-', '_'], ['+', '/'], $data));

            // Generate unique filename to avoid conflicts
            $fileExtension = pathinfo($filename, PATHINFO_EXTENSION);
            $baseName = pathinfo($filename, PATHINFO_FILENAME);
            $uniqueFilename = $baseName . '_' . uniqid() . '.' . $fileExtension;

            // Log::info('Attachment processed successfully', [
            //     'message_id' => $messageId,
            //     'original_filename' => $filename,
            //     'unique_filename' => $uniqueFilename,
            //     'decoded_size' => strlen($decodedData)
            // ]);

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

            // Log::info('Checking if message is reply to sent email (NO EMPLOYEE FILTER)', [
            //     'employee_id' => $employeeId,
            //     'subject' => $subject,
            //     'thread_id' => $threadId,
            //     'in_reply_to' => $inReplyTo
            // ]);

            // Method 3: Check if subject indicates a reply and we have the original
            if (preg_match('/^(Re:|RE:)/i', $subject)) {
                $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);

                // Log::info('Checking subject-based reply detection', [
                //     'employee_id' => $employeeId,
                //     'original_subject' => $subject,
                //     'clean_subject' => $cleanSubject
                // ]);

                $sentEmail = $query->where('subject', $cleanSubject)->first();
                if ($sentEmail) {
                    // Log::info('Reply identified by subject match!', [
                    //     'employee_id' => $employeeId,
                    //     'clean_subject' => $cleanSubject,
                    //     'sent_email_id' => $sentEmail->id,
                    //     'sent_email_agent_id' => $sentEmail->agent_id
                    // ]);
                    return true;
                } else {
                    Log::info('No exact subject match found', [
                        'clean_subject' => $cleanSubject
                    ]);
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
            // Log::info('Extracting message body', [
            //     'has_body_data' => isset($payload['body']['data']),
            //     'has_parts' => isset($payload['parts']),
            //     'mime_type' => $payload['mimeType'] ?? 'unknown'
            // ]);

            // If there's direct body data (simple single-part message)
            if (isset($payload['body']['data']) && !empty($payload['body']['data'])) {
                $body = base64_decode(str_replace(['-', '_'], ['+', '/'], $payload['body']['data']));
                // Log::info('Body extracted from direct body data', [
                //     'body_length' => strlen($body)
                // ]);
                return $body;
            }

            // If there are parts (multipart message, possibly with attachments)
            if (isset($payload['parts'])) {
                // Log::info('Processing message parts for body extraction', [
                //     'part_count' => count($payload['parts'])
                // ]);
                
                return $this->extractBodyFromParts($payload['parts']);
            }

            Log::warning('No body data found in message payload');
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

            // Log::info('Processing part for body extraction', [
            //     'part_index' => $index,
            //     'mime_type' => $mimeType,
            //     'has_filename' => !empty($filename),
            //     'has_body_data' => isset($part['body']['data'])
            // ]);

            // Skip attachments (parts with filenames)
            if (!empty($filename)) {
                Log::info('Skipping part with filename (attachment)', [
                    'part_index' => $index,
                    'filename' => $filename
                ]);
                continue;
            }

            // Extract text content from non-attachment parts
            if (isset($part['body']['data']) && !empty($part['body']['data'])) {
                $bodyContent = base64_decode(str_replace(['-', '_'], ['+', '/'], $part['body']['data']));
                
                if ($mimeType === 'text/html') {
                    $htmlBody = $bodyContent;
                    // Log::info('HTML body found', [
                    //     'part_index' => $index,
                    //     'body_length' => strlen($bodyContent)
                    // ]);
                } elseif ($mimeType === 'text/plain') {
                    $textBody = $bodyContent;
                    // Log::info('Text body found', [
                    //     'part_index' => $index,
                    //     'body_length' => strlen($bodyContent)
                    // ]);
                }
            }

            // Recursively check nested parts (for complex multipart structures)
            if (isset($part['parts'])) {
                // Log::info('Processing nested parts', [
                //     'parent_part_index' => $index,
                //     'nested_part_count' => count($part['parts'])
                // ]);
                
                $nestedBody = $this->extractBodyFromParts($part['parts']);
                if (!empty($nestedBody)) {
                    // If we haven't found a body yet, use the nested body
                    if (empty($htmlBody) && empty($textBody)) {
                        // Log::info('Using nested body content', [
                        //     'nested_body_length' => strlen($nestedBody)
                        // ]);
                        return $nestedBody;
                    }
                }
            }
        }

        // Prefer HTML body over text body (more formatting preserved)
        if (!empty($htmlBody)) {
            // Log::info('Returning HTML body', [
            //     'html_body_length' => strlen($htmlBody)
            // ]);
            return $htmlBody;
        }

        if (!empty($textBody)) {
            // Log::info('Returning text body', [
            //     'text_body_length' => strlen($textBody)
            // ]);
            return $textBody;
        }

        Log::warning('No body content found in any parts');
        return '';
    }

    /**
     * Store email reply in database
     */
    private function storeEmailReply(array $replyData): void
    {
        try {
            // Log::info('Attempting to store email reply', [
            //     'employee_id' => $replyData['employee_id'] ?? null,
            //     'message_id' => $replyData['message_id'],
            //     'subject' => $replyData['subject'],
            //     'attachment_count' => count($replyData['attachments'] ?? [])
            // ]);

            // Find the original sent email by thread_id, message_id, or subject
            $originalEmail = $this->findOriginalEmail(
                $replyData['thread_id'],
                $replyData['in_reply_to'],
                $replyData['subject'],
                $replyData['employee_id'] ?? null
            );

            // Extract sender email from "Name <email@domain.com>" format
            $fromEmail = $this->extractEmailAddress($replyData['from']);

            // Log::info('Extracted sender email', [
            //     'raw_from' => $replyData['from'],
            //     'extracted_email' => $fromEmail
            // ]);

            // Find or create contact
            $contact = $this->findOrCreateContact($fromEmail, $replyData['from']);

            // Log::info('Contact resolved', [
            //     'contact_id' => $contact->id,
            //     'contact_email' => $contact->email,
            //     'contact_name' => $contact->name
            // ]);

            // Store the reply in email_logs table
            if(!\App\Models\Tenant\EmailLog::on('tenant')->where('message_id', $replyData['message_id'])->exists()){
                Log::error('Duplicate Mail', [$replyData['message_id']
                    ]);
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
                    'is_read' => false
                ]);

            // Store attachments using addMedia
                if (!empty($replyData['attachments'])) {
                   // $this->storeEmailAttachmentsWithAddMedia($emailLog, $replyData['attachments']);
                } else {
                    // Log::info('No attachments to store for this reply', [
                    //     'email_log_id' => $emailLog->id
                    // ]);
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
                        $description = "📎 {$attachmentsCount} attachment" . ($attachmentsCount > 1 ? 's' : '');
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
            }
            // Log::info('Email reply stored successfully in database', [
            //     'employee_id' => $replyData['employee_id'] ?? null,
            //     'message_id' => $replyData['message_id'],
            //     'email_log_id' => $emailLog->id,
            //     'parent_email_id' => $originalEmail ? $originalEmail->id : null,
            //     'contact_id' => $contact->id,
            //     'agent_id' => $emailLog->agent_id,
            //     'attachment_count' => count($replyData['attachments'] ?? [])
            // ]);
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
            // Log::info('Starting to store attachments with addMedia', [
            //     'email_log_id' => $emailLog->id,
            //     'attachment_count' => count($attachments)
            // ]);

            foreach ($attachments as $index => $attachment) {
                // Log::info('Processing attachment for storage', [
                //     'email_log_id' => $emailLog->id,
                //     'attachment_index' => $index,
                //     'filename' => $attachment['original_filename']
                // ]);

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

                    // Log::info('Attachment stored using addMedia', [
                    //     'email_log_id' => $emailLog->id,
                    //     'filename' => $attachment['original_filename'],
                    //     'size' => $attachment['size']
                    // ]);
                } else {
                    Log::error('Failed to create temp file for attachment', [
                        'email_log_id' => $emailLog->id,
                        'filename' => $attachment['original_filename']
                    ]);
                }
            }

            // Log::info('All attachments stored successfully using addMedia', [
            //     'email_log_id' => $emailLog->id,
            //     'attachment_count' => count($attachments)
            // ]);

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

            // Log::info('Created temporary file for addMedia', [
            //     'temp_path' => $tempFilePath,
            //     'filename' => $attachment['original_filename'],
            //     'size' => strlen($attachment['decoded_data'])
            // ]);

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

            // Log::info('Finding original email - using same logic as isReplyToSentEmail', [
            //     'employee_id' => $employeeId,
            //     'thread_id' => $threadId,
            //     'in_reply_to' => $inReplyTo,
            //     'subject' => $subject
            // ]);

            // Method 1: Find by thread ID
            if ($threadId) {
                $originalEmail = $query->where('thread_id', $threadId)->first();
                if ($originalEmail) {
                    // Log::info('Original email found by thread ID', [
                    //     'thread_id' => $threadId,
                    //     'original_email_id' => $originalEmail->id,
                    //     'original_subject' => $originalEmail->subject
                    // ]);
                    return $originalEmail;
                }
            }

            // Method 2: Find by In-Reply-To header
            if ($inReplyTo) {
                $cleanInReplyTo = trim($inReplyTo, '<>');
                $originalEmail = $query->where('message_id', $cleanInReplyTo)->first();
                if ($originalEmail) {
                    // Log::info('Original email found by In-Reply-To', [
                    //     'in_reply_to' => $cleanInReplyTo,
                    //     'original_email_id' => $originalEmail->id,
                    //     'original_subject' => $originalEmail->subject
                    // ]);
                    return $originalEmail;
                }
            }

            // Method 3: EXACT SAME LOGIC AS isReplyToSentEmail - Check if subject indicates a reply
            if (preg_match('/^(Re:|RE:)/i', $subject)) {
                $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);

                // Log::info('Using EXACT same subject matching logic as isReplyToSentEmail method', [
                //     'clean_subject' => $cleanSubject,
                //     'employee_id' => $employeeId
                // ]);

                // Create fresh query for subject matching - SAME AS isReplyToSentEmail
                $subjectQuery = \App\Models\Tenant\EmailLog::on('tenant')->where('email_type', 'sent');
                $originalEmail = $subjectQuery->where('subject', $cleanSubject)->first();

                if ($originalEmail) {
                    // Log::info('Original email found by EXACT subject match', [
                    //     'clean_subject' => $cleanSubject,
                    //     'original_email_id' => $originalEmail->id,
                    //     'original_subject' => $originalEmail->subject
                    // ]);
                    return $originalEmail;
                } else {
                    // Debug: Let's see what subjects we DO have
                    $allSentEmails = \App\Models\Tenant\EmailLog::on('tenant')
                        ->where('email_type', 'sent')
                        ->pluck('subject', 'id')
                        ->toArray();

                    // Log::info('All sent email subjects in database', [
                    //     'clean_subject_looking_for' => $cleanSubject,
                    //     'all_sent_subjects' => $allSentEmails
                    // ]);
                }
            }

            // Log::warning('No original email found by any method', [
            //     'thread_id' => $threadId,
            //     'in_reply_to' => $inReplyTo,
            //     'clean_subject' => preg_match('/^(Re:|RE:)/i', $subject) ? preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject) : null,
            //     'employee_id' => $employeeId
            // ]);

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

            // Log::info('Created new contact from Gmail reply', [
            //     'contact_id' => $contact->id,
            //     'email' => $email,
            //     'name' => $name
            // ]);
        } else {
            Log::info('Using existing contact', [
                'contact_id' => $contact->id,
                'email' => $email
            ]);
        }

        return $contact;
    }

    /**
     * Check if token is expired for specific employee
     */
    private function isTokenExpired($employeeId = null): bool
    {
        $expiresAt = $this->getEmployeeIntegrationValue('expires_at', $employeeId);
        if (!$expiresAt) {
            return true;
        }
        return now()->isAfter(\Carbon\Carbon::parse($expiresAt));
    }

    /**
     * Refresh Gmail token for specific employee
     */
    private function refreshToken($employeeId = null): bool
    {
        try {
            $refreshToken = $this->getEmployeeIntegrationValue('refresh_token', $employeeId);
            if (!$refreshToken) {
                Log::error('No refresh token found', ['employee_id' => $employeeId]);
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
                $this->setEmployeeIntegrationValue('access_token', $data['access_token'], $employeeId);
                $this->setEmployeeIntegrationValue('expires_at', now()->addSeconds((int)$data['expires_in'])->toDateTimeString(), $employeeId);

                // Log::info('Token refreshed successfully', ['employee_id' => $employeeId]);
                return true;
            }

            Log::error('Failed to refresh token', [
                'employee_id' => $employeeId,
                'response' => $response->json()
            ]);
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