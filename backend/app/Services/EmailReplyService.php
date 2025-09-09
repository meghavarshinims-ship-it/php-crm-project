<?php

namespace App\Services;

use App\Models\Tenant\Contact;
use App\Models\Tenant\MessageLog;
use App\Models\Company;
use Illuminate\Support\Facades\Log;
use Google_Client;
use Google_Service_Gmail;

class EmailReplyService
{
    protected $googleClient;

    public function __construct()
    {
        $this->googleClient = new Google_Client();
        $this->googleClient->setClientId(config('services.google.client_id'));
        $this->googleClient->setClientSecret(config('services.google.client_secret'));
        $this->googleClient->setRedirectUri(config('services.google.redirect'));
        $this->googleClient->setScopes([Google_Service_Gmail::GMAIL_READONLY]);
    }

    public function processGmailNotification(string $emailAddress, string $historyId): void
    {
        try {
            // Find company by email address
            $company = Company::where('email', $emailAddress)->first();

            if (!$company) {
                Log::info('No company found for Gmail notification', [
                    'email' => $emailAddress
                ]);
                return;
            }

            // Switch to tenant database
            $this->switchToTenantDatabase($company);

            // Get Gmail service
            $gmail = new Google_Service_Gmail($this->googleClient);

            // Get message history since last check
            $history = $gmail->users_history->listUsersHistory('me', [
                'startHistoryId' => $historyId,
                'historyTypes' => ['messageAdded']
            ]);

            foreach ($history->getHistory() as $historyRecord) {
                foreach ($historyRecord->getMessagesAdded() as $messageAdded) {
                    $this->processGmailMessage($gmail, $messageAdded->getMessage());
                }
            }
        } catch (\Exception $e) {
            Log::error('Error processing Gmail notification', [
                'error' => $e->getMessage(),
                'email' => $emailAddress
            ]);
        } finally {
            $this->resetToMasterDatabase();
        }
    }
    public function processSendGridInboundEmail(array $emailData): void
    {
        try {
            // Find tenant by "to" email address
            $toEmail = $emailData['to'];
            $company = Company::where('email', $toEmail)->first();

            if (!$company) {
                Log::info('No company found for inbound email', [
                    'to_email' => $toEmail
                ]);
                return;
            }

            // Switch to tenant database
            $this->switchToTenantDatabase($company);

            // Find contact by from email
            $contact = Contact::where('email', $emailData['from_email'])->first();

            if (!$contact) {
                Log::info('No contact found for email reply', [
                    'from_email' => $emailData['from_email'],
                    'subject' => $emailData['subject']
                ]);
                return;
            }

            // Use text content, fallback to HTML
            $messageContent = !empty($emailData['text']) ? $emailData['text'] : strip_tags($emailData['html']);

            // Create message log entry
            $messageLog = $contact->messageLogs()->create([
                'type' => MessageLog::TYPE_EMAIL,
                'to' => $toEmail,
                'message' => $messageContent,
                'status' => true,
                'response' => json_encode([
                    'from' => $emailData['from'],
                    'subject' => $emailData['subject'],
                    'processed_at' => now()->toISOString(),
                    'processed_by' => 'sendgrid_webhook',
                    'raw_data' => $emailData['raw_data']
                ]),
                'direction' => 'incoming',
                'is_read' => false,
            ]);

            Log::info('SendGrid email reply saved to database', [
                'contact_id' => $contact->id,
                'message_log_id' => $messageLog->id,
                'from' => $emailData['from_email']
            ]);
        } catch (\Exception $e) {
            Log::error('Error processing SendGrid inbound email', [
                'error' => $e->getMessage(),
                'email_data' => $emailData
            ]);
        } finally {
            $this->resetToMasterDatabase();
        }
    }

    private function processGmailMessage(Google_Service_Gmail $gmail, $message): void
    {
        try {
            $messageId = $message->getId();
            $fullMessage = $gmail->users_messages->get('me', $messageId);

            $headers = $fullMessage->getPayload()->getHeaders();
            $from = $this->getHeaderValue($headers, 'From');
            $subject = $this->getHeaderValue($headers, 'Subject');
            $inReplyTo = $this->getHeaderValue($headers, 'In-Reply-To');

            // Extract email address from "From" header
            preg_match('/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/', $from, $matches);
            $fromEmail = $matches[1] ?? '';

            if (!$fromEmail) {
                return;
            }

            // Find contact by email
            $contact = Contact::where('email', $fromEmail)->first();

            if (!$contact) {
                Log::info('No contact found for email reply', [
                    'from_email' => $fromEmail,
                    'subject' => $subject
                ]);
                return;
            }

            // Get message body
            $body = $this->extractMessageBody($fullMessage->getPayload());

            // Create message log entry
            $messageLog = $contact->messageLogs()->create([
                'type' => MessageLog::TYPE_EMAIL,
                'to' => config('mail.from.address'),
                'message' => $body,
                'status' => true,
                'response' => json_encode([
                    'gmail_message_id' => $messageId,
                    'from' => $from,
                    'subject' => $subject,
                    'in_reply_to' => $inReplyTo,
                    'processed_at' => now()->toISOString(),
                    'processed_by' => 'gmail_webhook'
                ]),
                'direction' => 'incoming',
                'is_read' => false,
            ]);

            Log::info('Email reply saved to database', [
                'contact_id' => $contact->id,
                'message_log_id' => $messageLog->id,
                'gmail_message_id' => $messageId,
                'from' => $fromEmail
            ]);
        } catch (\Exception $e) {
            Log::error('Error processing Gmail message', [
                'error' => $e->getMessage(),
                'message_id' => $messageId ?? 'unknown'
            ]);
        }
    }

    private function getHeaderValue(array $headers, string $name): string
    {
        foreach ($headers as $header) {
            if ($header->getName() === $name) {
                return $header->getValue();
            }
        }
        return '';
    }

    private function extractMessageBody($payload): string
    {
        if ($payload->getBody() && $payload->getBody()->getData()) {
            return base64_decode(str_replace(['-', '_'], ['+', '/'], $payload->getBody()->getData()));
        }

        if ($payload->getParts()) {
            foreach ($payload->getParts() as $part) {
                if ($part->getMimeType() === 'text/plain' || $part->getMimeType() === 'text/html') {
                    if ($part->getBody() && $part->getBody()->getData()) {
                        return base64_decode(str_replace(['-', '_'], ['+', '/'], $part->getBody()->getData()));
                    }
                }
            }
        }

        return '[No readable content]';
    }

    private function switchToTenantDatabase(Company $company): void
    {
        config(['database.connections.tenant.database' => $company->db_name]);
        \DB::purge('tenant');
        \DB::reconnect('tenant');
    }

    private function resetToMasterDatabase(): void
    {
        \DB::setDefaultConnection('mysql');
    }
}
