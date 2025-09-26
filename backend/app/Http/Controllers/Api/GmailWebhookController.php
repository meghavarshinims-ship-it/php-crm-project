<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Services\EmailReplyService;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;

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
            
            Log::info('Gmail webhook payload', [
                'tenant_id' => $tenantId,
                'employee_id' => $employeeId,
                'has_message' => isset($decodedMessage['message']),
                'has_data' => isset($decodedMessage['message']['data'])
            ]);
            
            if (isset($decodedMessage['message']['data'])) {
                $messageData = json_decode(base64_decode($decodedMessage['message']['data']), true);
               
                Log::info('Gmail webhook message data', [
                    'tenant_id' => $tenantId,
                    'employee_id' => $employeeId,
                    'email_address' => $messageData['emailAddress'] ?? null,
                    'history_id' => $messageData['historyId'] ?? null
                ]);

                if (isset($messageData['emailAddress']) && isset($messageData['historyId'])) {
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
     * Process Gmail history changes to detect replies for specific employee
     */
    private function processGmailHistoryChange(string $emailAddress, string $historyId, $employeeId = null): void
    {
        try {
            Log::info('Processing Gmail history change', [
                'email' => $emailAddress,
                'history_id' => $historyId,
                'employee_id' => $employeeId
            ]);

            // Get stored access token for this employee
            $accessToken = $this->getEmployeeIntegrationValue('access_token', $employeeId);
            $lastHistoryId = $this->getEmployeeIntegrationValue('history_id', $employeeId);

            if (!$accessToken) {
                Log::error('No Gmail access token found', [
                    'employee_id' => $employeeId,
                    'email' => $emailAddress
                ]);
                return;
            }

            // Check if token is expired and refresh if needed
            if ($this->isTokenExpired($employeeId)) {
                Log::info('Token expired, attempting refresh', ['employee_id' => $employeeId]);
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

            Log::info('Gmail profile data', [
                'employee_id' => $employeeId,
                'current_history_id' => $currentHistoryId,
                'webhook_history_id' => $historyId,
                'stored_history_id' => $lastHistoryId
            ]);

            // Use the stored history ID if available, otherwise use current - 100 for safety
            $startHistoryId = $lastHistoryId ?: (string)((int)$currentHistoryId - 100);

            // Get history changes
            $historyResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/history', [
                'startHistoryId' => $startHistoryId,
                'historyTypes' => 'messageAdded'
            ]);

            Log::info('History API request', [
                'employee_id' => $employeeId,
                'start_history_id' => $startHistoryId,
                'current_history_id' => $currentHistoryId,
                'status' => $historyResponse->status()
            ]);

            if ($historyResponse->successful()) {
                $historyData = $historyResponse->json();
                
                Log::info('History response received', [
                    'employee_id' => $employeeId,
                    'has_history' => isset($historyData['history']),
                    'history_count' => count($historyData['history'] ?? []),
                    'next_page_token' => $historyData['nextPageToken'] ?? null
                ]);

                if (isset($historyData['history'])) {
                    foreach ($historyData['history'] as $historyItem) {
                        if (isset($historyItem['messagesAdded'])) {
                            foreach ($historyItem['messagesAdded'] as $messageAdded) {
                                Log::info('Processing new message', [
                                    'employee_id' => $employeeId,
                                    'message_id' => $messageAdded['message']['id']
                                ]);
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
                    Log::info('History ID too old, fetching recent messages instead', ['employee_id' => $employeeId]);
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
                
                return $integration ? $integration->value : null;
            } else {
                // Fallback to old method without master_id
                $integration = Integration::on('tenant')
                    ->where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->whereNull('master_id')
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
        } catch (\Exception $e) {
            Log::error('Error setting employee integration value', [
                'key' => $key,
                'value' => $value,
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
            Log::info('Fetching recent messages from Gmail', ['employee_id' => $employeeId]);

            $messagesResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/messages', [
                'labelIds' => 'INBOX',
                'maxResults' => 10,
            ]);

            if ($messagesResponse->successful()) {
                $messagesData = $messagesResponse->json();
                
                Log::info('Recent messages fetched', [
                    'employee_id' => $employeeId,
                    'message_count' => count($messagesData['messages'] ?? [])
                ]);

                if (isset($messagesData['messages'])) {
                    foreach ($messagesData['messages'] as $message) {
                        Log::info('Processing recent message', [
                            'employee_id' => $employeeId,
                            'message_id' => $message['id']
                        ]);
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
                }
            }

            // Check if this is a reply to our sent email (employee-specific)
            $isReply = $this->isReplyToSentEmail($subject, $inReplyTo, $references, $threadId, $employeeId);

            if ($isReply) {
                // Extract email body
                $body = $this->extractMessageBody($message['payload']);
                
                // Store the reply in database
                $this->storeEmailReply([
                    'message_id' => $messageId,
                    'thread_id' => $threadId,
                    'subject' => $subject,
                    'from' => $from,
                    'to' => $to,
                    'body' => $body,
                    'in_reply_to' => $inReplyTo,
                    'references' => $references,
                    'received_at' => now(),
                    'employee_id' => $employeeId
                ]);

                Log::info('Gmail reply stored', [
                    'employee_id' => $employeeId,
                    'message_id' => $messageId,
                    'subject' => $subject,
                    'from' => $from
                ]);
            } else {
                Log::info('Message is not a reply to sent email', [
                    'employee_id' => $employeeId,
                    'message_id' => $messageId,
                    'subject' => $subject
                ]);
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
     * Check if message is a reply to our sent email (employee-specific)
     */
    private function isReplyToSentEmail(string $subject, string $inReplyTo, string $references, string $threadId, $employeeId = null): bool
    {
        $query = \App\Models\Tenant\EmailLog::on('tenant')->where('email_type', 'sent');
        
        // Add employee filter if available
        if ($employeeId) {
            $query->where('agent_id', $employeeId);
        }

        // Method 1: Check by thread ID
        if ($threadId) {
            $sentEmail = $query->where('thread_id', $threadId)->exists();
            if ($sentEmail) {
                Log::info('Reply identified by thread ID', [
                    'employee_id' => $employeeId,
                    'thread_id' => $threadId
                ]);
                return true;
            }
        }

        // Method 2: Check by In-Reply-To header
        if ($inReplyTo) {
            $cleanInReplyTo = trim($inReplyTo, '<>');
            $sentEmail = $query->where('message_id', $cleanInReplyTo)->exists();
            if ($sentEmail) {
                Log::info('Reply identified by In-Reply-To header', [
                    'employee_id' => $employeeId,
                    'in_reply_to' => $cleanInReplyTo
                ]);
                return true;
            }
        }

        // Method 3: Check if subject indicates a reply and we have the original
        if (preg_match('/^(Re:|RE:)/i', $subject)) {
            $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);
            $sentEmail = $query->where('subject', $cleanSubject)->exists();
            if ($sentEmail) {
                Log::info('Reply identified by subject', [
                    'employee_id' => $employeeId,
                    'clean_subject' => $cleanSubject
                ]);
                return true;
            }
        }

        return false;
    }

    /**
     * Extract message body from Gmail payload
     */
    private function extractMessageBody(array $payload): string
    {
        if (isset($payload['body']['data'])) {
            return base64_decode(str_replace(['-', '_'], ['+', '/'], $payload['body']['data']));
        }

        if (isset($payload['parts'])) {
            foreach ($payload['parts'] as $part) {
                if ($part['mimeType'] === 'text/plain' && isset($part['body']['data'])) {
                    return base64_decode(str_replace(['-', '_'], ['+', '/'], $part['body']['data']));
                }
                if ($part['mimeType'] === 'text/html' && isset($part['body']['data'])) {
                    return base64_decode(str_replace(['-', '_'], ['+', '/'], $part['body']['data']));
                }
            }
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

            // Store the reply in email_logs table
            \App\Models\Tenant\EmailLog::on('tenant')->create([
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

            // Mark original email as having replies if found
            if ($originalEmail) {
                $originalEmail->update(['is_read' => false]); // Mark as unread to notify agent
            }

            Log::info('Email reply stored successfully', [
                'employee_id' => $replyData['employee_id'] ?? null,
                'message_id' => $replyData['message_id'],
                'parent_email_id' => $originalEmail ? $originalEmail->id : null,
                'contact_id' => $contact->id
            ]);

        } catch (\Exception $e) {
            Log::error('Error storing email reply', [
                'employee_id' => $replyData['employee_id'] ?? null,
                'message_id' => $replyData['message_id'],
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Find the original sent email (employee-specific)
     */
    private function findOriginalEmail(?string $threadId, ?string $inReplyTo, string $subject, $employeeId = null): ?\App\Models\Tenant\EmailLog
    {
        $query = \App\Models\Tenant\EmailLog::on('tenant')->where('email_type', 'sent');
        
        // Add employee filter if available
        if ($employeeId) {
            $query->where('agent_id', $employeeId);
        }

        // Method 1: Find by thread ID (most reliable for Gmail)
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

        // Method 3: Find by subject (remove Re:, RE:, etc.)
        $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);
        $originalEmail = $query->where('subject', $cleanSubject)->orderBy('sent_at', 'desc')->first();

        return $originalEmail;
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
                
                Log::info('Token refreshed successfully', ['employee_id' => $employeeId]);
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