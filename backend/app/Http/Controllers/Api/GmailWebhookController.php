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
     * Handle Gmail push notifications for specific tenant
     */
    public function handleGmailWebhook(Request $request, $tenantId): JsonResponse
    {
        try {
            $company = Company::where('identifier', $tenantId)->first();

            if (!$company) {
                //return response()->json(['message' => $requestIdentifier . ' Tenant not found.'], 404);
            } else {
                Config::set('database.connections.tenant.database', $company->database_name);
                DB::purge('tenant');
                DB::reconnect('tenant');
            }

            // Decode the Pub/Sub message
            $payload = $request->getContent();
            $decodedMessage = json_decode($payload, true);
            
            if (isset($decodedMessage['message']['data'])) {
                $messageData = json_decode(base64_decode($decodedMessage['message']['data']), true);
               
                Log::info('Gmail webhook received for tenant', [
                    'tenant_id' => $tenantId,
                    'email_address' => $messageData['emailAddress'] ?? null,
                    'history_id' => $messageData['historyId'] ?? null
                ]);

                if (isset($messageData['emailAddress']) && isset($messageData['historyId'])) {
                    $this->processGmailHistoryChange(
                        $messageData['emailAddress'],
                        $messageData['historyId']
                    );
                }
            }

            return response()->json(['status' => 'success'], 200);

        } catch (\Exception $e) {
            Log::error('Error processing Gmail webhook', [
                'tenant_id' => $tenantId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json(['error' => 'Internal server error'], 500);
        }
    }

    /**
 * Process Gmail history changes to detect replies
 */
private function processGmailHistoryChange(string $emailAddress, string $historyId): void
{
    try {
        // Get stored access token for this tenant
        $accessToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');
        $lastHistoryId = Integration::getValue(Integration::PROVIDER_GMAIL, 'history_id');

        if (!$accessToken) {
            Log::error('No Gmail access token found for tenant');
            return;
        }

        // Check if token is expired and refresh if needed
        if ($this->isTokenExpired()) {
            $refreshResult = $this->refreshToken();
            if (!$refreshResult) {
                Log::error('Failed to refresh Gmail token');
                return;
            }
            $accessToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');
        }

        // First, get the current profile to get a valid history ID
        $profileResponse = Http::withHeaders([
            'Authorization' => 'Bearer ' . $accessToken,
        ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

        if (!$profileResponse->successful()) {
            Log::error('Failed to get Gmail profile', [
                'status' => $profileResponse->status(),
                'response' => $profileResponse->json()
            ]);
            return;
        }

        $profileData = $profileResponse->json();
        $currentHistoryId = $profileData['historyId'];

        Log::info('Gmail profile data', [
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
            'start_history_id' => $startHistoryId,
            'current_history_id' => $currentHistoryId,
            'status' => $historyResponse->status()
        ]);

        if ($historyResponse->successful()) {
            $historyData = $historyResponse->json();
            
            Log::info('History response received', [
                'has_history' => isset($historyData['history']),
                'history_count' => count($historyData['history'] ?? []),
                'next_page_token' => $historyData['nextPageToken'] ?? null
            ]);

            if (isset($historyData['history'])) {
                foreach ($historyData['history'] as $historyItem) {
                    if (isset($historyItem['messagesAdded'])) {
                        foreach ($historyItem['messagesAdded'] as $messageAdded) {
                            Log::info('Processing new message', [
                                'message_id' => $messageAdded['message']['id']
                            ]);
                            $this->processNewMessage($accessToken, $messageAdded['message']['id']);
                        }
                    }
                }
            } else {
                Log::info('No new messages found in history');
            }

            // Update last processed history ID to current
            Integration::setValue(Integration::PROVIDER_GMAIL, 'history_id', $currentHistoryId);

        } else {
            $errorData = $historyResponse->json();
            Log::error('Gmail history API error', [
                'status' => $historyResponse->status(),
                'error' => $errorData,
                'start_history_id' => $startHistoryId
            ]);

            // If history ID is too old, reset to current and try a simple message list
            if (isset($errorData['error']['code']) && $errorData['error']['code'] == 404) {
                Log::info('History ID too old, fetching recent messages instead');
                $this->fetchRecentMessages($accessToken);
                Integration::setValue(Integration::PROVIDER_GMAIL, 'history_id', $currentHistoryId);
            }
        }

    } catch (\Exception $e) {
        Log::error('Error processing Gmail history change', [
            'email' => $emailAddress,
            'history_id' => $historyId,
            'error' => $e->getMessage()
        ]);
    }
}

/**
 * Fetch recent messages when history API fails
 */
private function fetchRecentMessages(string $accessToken): void
{
    try {
        Log::info('Fetching recent messages from Gmail');

        $messagesResponse = Http::withHeaders([
            'Authorization' => 'Bearer ' . $accessToken,
        ])->get('https://gmail.googleapis.com/gmail/v1/users/me/messages', [
            'labelIds' => 'INBOX',
            'maxResults' => 10,
            //'q' => 'is:unread' // Only get unread messages
        ]);

        if ($messagesResponse->successful()) {
            $messagesData = $messagesResponse->json();
            
            Log::info('Recent messages fetched', [
                'message_count' => count($messagesData['messages'] ?? [])
            ]);

            if (isset($messagesData['messages'])) {
                foreach ($messagesData['messages'] as $message) {
                    Log::info('Processing recent message', [
                        'message_id' => $message['id']
                    ]);
                    $this->processNewMessage($accessToken, $message['id']);
                }
            }
        } else {
            Log::error('Failed to fetch recent messages', [
                'status' => $messagesResponse->status(),
                'response' => $messagesResponse->json()
            ]);
        }

    } catch (\Exception $e) {
        Log::error('Error fetching recent messages', [
            'error' => $e->getMessage()
        ]);
    }
}

    /**
     * Process new message to check if it's a reply to our sent emails
     */
    private function processNewMessage(string $accessToken, string $messageId): void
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

            // Check if this is a reply to our sent email
            $isReply = $this->isReplyToSentEmail($subject, $inReplyTo, $references, $threadId);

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
                    'received_at' => now()
                ]);

                Log::info('Gmail reply stored', [
                    'message_id' => $messageId,
                    'subject' => $subject,
                    'from' => $from
                ]);
            }

        } catch (\Exception $e) {
            Log::error('Error processing new Gmail message', [
                'message_id' => $messageId,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Check if message is a reply to our sent email
     */
    private function isReplyToSentEmail(string $subject, string $inReplyTo, string $references, string $threadId): bool
    {
        // Method 1: Check by thread ID
        if ($threadId) {
            $sentEmail = \App\Models\Tenant\EmailLog::where('thread_id', $threadId)
                ->where('email_type', 'sent')
                ->exists();
            if ($sentEmail) {
                return true;
            }
        }

        // Method 2: Check by In-Reply-To header
        if ($inReplyTo) {
            $cleanInReplyTo = trim($inReplyTo, '<>');
            $sentEmail = \App\Models\Tenant\EmailLog::where('message_id', $cleanInReplyTo)
                ->where('email_type', 'sent')
                ->exists();
            if ($sentEmail) {
                return true;
            }
        }

        // Method 3: Check if subject indicates a reply and we have the original
        if (preg_match('/^(Re:|RE:)/i', $subject)) {
            $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);
            $sentEmail = \App\Models\Tenant\EmailLog::where('subject', $cleanSubject)
                ->where('email_type', 'sent')
                ->exists();
            if ($sentEmail) {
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
                $replyData['subject']
            );

            // Extract sender email from "Name <email@domain.com>" format
            $fromEmail = $this->extractEmailAddress($replyData['from']);
            
            // Find or create contact
            $contact = $this->findOrCreateContact($fromEmail, $replyData['from']);

            // Store the reply in email_logs table
            \App\Models\Tenant\EmailLog::create([
                'parent_id' => $originalEmail ? $originalEmail->id : null,
                'agent_id' => $originalEmail ? $originalEmail->agent_id : null,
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
                'message_id' => $replyData['message_id'],
                'parent_email_id' => $originalEmail ? $originalEmail->id : null,
                'contact_id' => $contact->id
            ]);

        } catch (\Exception $e) {
            Log::error('Error storing email reply', [
                'message_id' => $replyData['message_id'],
                'error' => $e->getMessage()
            ]);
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
     * Find the original sent email
     */
    private function findOriginalEmail(?string $threadId, ?string $inReplyTo, string $subject): ?\App\Models\Tenant\EmailLog
    {
        // Method 1: Find by thread ID (most reliable for Gmail)
        if ($threadId) {
            $originalEmail = \App\Models\Tenant\EmailLog::where('thread_id', $threadId)
                ->where('email_type', 'sent')
                ->first();
            
            if ($originalEmail) {
                return $originalEmail;
            }
        }

        // Method 2: Find by In-Reply-To header
        if ($inReplyTo) {
            $cleanInReplyTo = trim($inReplyTo, '<>');
            $originalEmail = \App\Models\Tenant\EmailLog::where('message_id', $cleanInReplyTo)
                ->where('email_type', 'sent')
                ->first();
            
            if ($originalEmail) {
                return $originalEmail;
            }
        }

        // Method 3: Find by subject (remove Re:, RE:, etc.)
        $cleanSubject = preg_replace('/^(Re:|RE:|Fwd:|FWD:)\s*/i', '', $subject);
        $originalEmail = \App\Models\Tenant\EmailLog::where('subject', $cleanSubject)
            ->where('email_type', 'sent')
            ->orderBy('sent_at', 'desc')
            ->first();

        return $originalEmail;
    }
    /**
     * Find or create contact based on email
     */
    private function findOrCreateContact(string $email, string $fullName): \App\Models\Tenant\Contact
    {
        $contact = \App\Models\Tenant\Contact::where('email', $email)->first();

        if (!$contact) {
            // Extract name from "Full Name <email@domain.com>" format
            $name = trim(preg_replace('/<[^>]+>/', '', $fullName));
            if (empty($name)) {
                $name = explode('@', $email)[0]; // Use part before @ as name
            }

            $contact = \App\Models\Tenant\Contact::create([
                'name' => $name,
                'email' => $email,
                'source' => 'gmail_reply'
            ]);
        }
        
        return $contact;
    }

    /**
     * Check if token is expired
     */
    private function isTokenExpired(): bool
    {
        $expiresAt = Integration::getValue(Integration::PROVIDER_GMAIL, 'expires_at');
        if (!$expiresAt) {
            return true;
        }
        return now()->isAfter(\Carbon\Carbon::parse($expiresAt));
    }

    /**
     * Refresh Gmail token
     */
    private function refreshToken(): bool
    {
        try {
            $refreshToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'refresh_token');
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
                Integration::setValue(Integration::PROVIDER_GMAIL, 'access_token', $data['access_token']);
                Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_at', now()->addSeconds($data['expires_in'])->toISOString());
                return true;
            }

            return false;
        } catch (\Exception $e) {
            Log::error('Failed to refresh Gmail token', ['error' => $e->getMessage()]);
            return false;
        }
    }
}