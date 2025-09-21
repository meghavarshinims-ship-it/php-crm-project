<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Google\Client as GoogleClient;
use Microsoft\Graph\Graph;
use Microsoft\Graph\Model;

class EmailIntegrationController extends Controller
{
    /**
     * Login with Gmail - Save access token
     */
    public function loginWithGmail(Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
            'refresh_token' => 'required|string',
            'expires_in' => 'required|integer',
        ]);

        try {
            // Store Gmail credentials
            Integration::setValue(Integration::PROVIDER_GMAIL, 'access_token', $request->access_token);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'refresh_token', $request->refresh_token);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_in', $request->expires_in);
            Integration::setValue(Integration::PROVIDER_GMAIL, 'expires_at', now()->addSeconds($request->expires_in)->toISOString());
            Integration::setValue(Integration::PROVIDER_GMAIL, 'connected_at', now()->toISOString());
            Integration::setValue(Integration::PROVIDER_GMAIL, 'status', 'connected');

            // Get user profile
            $userProfile = $this->getGmailUserProfile($request->access_token);
            
            if ($userProfile) {
                Integration::setValue(Integration::PROVIDER_GMAIL, 'email', $userProfile['email']);
                Integration::setValue(Integration::PROVIDER_GMAIL, 'name', $userProfile['name']);
            }

            Log::info('Gmail integration successful', [
                'email' => $userProfile['email'] ?? null
            ]);

            return apiResponse(200, 'Gmail connected successfully', [
                'status' => 'connected',
                'email' => $userProfile['email'] ?? null,
                'connected_at' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Gmail integration failed', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to connect Gmail', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Login with Outlook - Save access token
     */
    public function loginWithOutlook(Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
           // 'refresh_token' => 'required|string',
            'expires_in' => 'required|integer',
        ]);

        try {
            // Store Outlook credentials
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'access_token', $request->access_token);
          //  Integration::setValue(Integration::PROVIDER_OUTLOOK, 'refresh_token', $request->refresh_token);
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'expires_in', $request->expires_in);
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'expires_at', now()->addSeconds($request->expires_in)->toISOString());
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'connected_at', now()->toISOString());
            Integration::setValue(Integration::PROVIDER_OUTLOOK, 'status', 'connected');

            // Get user profile
            $userProfile = $this->getOutlookUserProfile($request->access_token);
            
            if ($userProfile) {
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'email', $userProfile['email']);
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'name', $userProfile['name']);
            }

            Log::info('Outlook integration successful', [
                'email' => $userProfile['email'] ?? null
            ]);

            return apiResponse(200, 'Outlook connected successfully', [
                'status' => 'connected',
                'email' => $userProfile['email'] ?? null,
                'connected_at' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Outlook integration failed', [
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, 'Failed to connect Outlook', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * List Gmail emails based on sent email subjects
     */
    public function listGmailEmails(Request $request)
    {
        $request->validate([
            'contact_id' => 'required|integer|exists:tenant.contacts,id',
            'limit' => 'nullable|integer|min:1|max:50'
        ]);

        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');
            
            if (!$accessToken) {
                return apiResponse(401, 'Gmail not connected', [
                    'error' => 'Please connect your Gmail account first'
                ]);
            }

            // Check if token is expired
            if ($this->isGmailTokenExpired()) {
                $refreshResult = $this->refreshGmailToken();
                if (!$refreshResult) {
                    return apiResponse(401, 'Gmail token expired', [
                        'error' => 'Please reconnect your Gmail account'
                    ]);
                }
                $accessToken = Integration::getValue(Integration::PROVIDER_GMAIL, 'access_token');
            }

            // Get sent email subjects for this contact
            $sentSubjects = EmailLog::where('contact_id', $request->contact_id)
                ->whereNotNull('subject')
                ->pluck('subject')
                ->unique()
                ->toArray();

            if (empty($sentSubjects)) {
                return apiResponse(200, 'No sent emails found for this contact', [
                    'emails' => []
                ]);
            }

            $allEmails = [];
            $limit = $request->get('limit', 20);

            foreach ($sentSubjects as $subject) {
                $emails = $this->fetchGmailEmailsBySubject($accessToken, $subject, $limit);
                $allEmails = array_merge($allEmails, $emails);
            }

            // Sort by date descending
            usort($allEmails, function($a, $b) {
                return strtotime($b['date']) - strtotime($a['date']);
            });

            // Limit results
            $allEmails = array_slice($allEmails, 0, $limit);

            return apiResponse(200, 'Gmail emails retrieved successfully', [
                'emails' => $allEmails,
                'total_subjects_checked' => count($sentSubjects)
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch Gmail emails', [
                'error' => $e->getMessage(),
                'contact_id' => $request->contact_id
            ]);

            return apiResponse(500, 'Failed to fetch Gmail emails', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * List Outlook emails based on sent email subjects
     */
    public function listOutlookEmails(Request $request)
    {
        $request->validate([
            'contact_id' => 'required|integer|exists:tenant.contacts,id',
            'limit' => 'nullable|integer|min:1|max:50'
        ]);

        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'access_token');
            
            if (!$accessToken) {
                return apiResponse(401, 'Outlook not connected', [
                    'error' => 'Please connect your Outlook account first'
                ]);
            }

            // Check if token is expired
            if ($this->isOutlookTokenExpired()) {
                $refreshResult = $this->refreshOutlookToken();
                if (!$refreshResult) {
                    return apiResponse(401, 'Outlook token expired', [
                        'error' => 'Please reconnect your Outlook account'
                    ]);
                }
                $accessToken = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'access_token');
            }

            // Get sent email subjects for this contact
            $sentSubjects = EmailLog::where('contact_id', $request->contact_id)
                ->whereNotNull('subject')
                ->pluck('subject')
                ->unique()
                ->toArray();

            if (empty($sentSubjects)) {
                return apiResponse(200, 'No sent emails found for this contact', [
                    'emails' => []
                ]);
            }

            $allEmails = [];
            $limit = $request->get('limit', 20);

            foreach ($sentSubjects as $subject) {
                $emails = $this->fetchOutlookEmailsBySubject($accessToken, $subject, $limit);
                $allEmails = array_merge($allEmails, $emails);
            }

            // Sort by date descending
            usort($allEmails, function($a, $b) {
                return strtotime($b['date']) - strtotime($a['date']);
            });

            // Limit results
            $allEmails = array_slice($allEmails, 0, $limit);

            return apiResponse(200, 'Outlook emails retrieved successfully', [
                'emails' => $allEmails,
                'total_subjects_checked' => count($sentSubjects)
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch Outlook emails', [
                'error' => $e->getMessage(),
                'contact_id' => $request->contact_id
            ]);

            return apiResponse(500, 'Failed to fetch Outlook emails', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get Gmail user profile
     */
    private function getGmailUserProfile($accessToken)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/profile');

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'email' => $data['emailAddress'],
                    'name' => $data['emailAddress'] // Gmail API doesn't provide name in profile
                ];
            }

            return null;
        } catch (\Exception $e) {
            Log::error('Failed to get Gmail user profile', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Get Outlook user profile
     */
    private function getOutlookUserProfile($accessToken)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://graph.microsoft.com/v1.0/me');

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'email' => $data['mail'] ?? $data['userPrincipalName'],
                    'name' => $data['displayName']
                ];
            }

            return null;
        } catch (\Exception $e) {
            Log::error('Failed to get Outlook user profile', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Fetch Gmail emails by subject
     */
    private function fetchGmailEmailsBySubject($accessToken, $subject, $limit = 20)
    {
        try {
            $query = 'subject:"' . $subject . '"';
            
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/messages', [
                'q' => $query,
                'maxResults' => $limit
            ]);

            if (!$response->successful()) {
                return [];
            }

            $messages = $response->json()['messages'] ?? [];
            $emails = [];

            foreach ($messages as $message) {
                $messageDetail = $this->getGmailMessageDetail($accessToken, $message['id']);
                if ($messageDetail) {
                    $emails[] = $messageDetail;
                }
            }

            return $emails;
        } catch (\Exception $e) {
            Log::error('Failed to fetch Gmail emails by subject', [
                'error' => $e->getMessage(),
                'subject' => $subject
            ]);
            return [];
        }
    }

    /**
     * Get Gmail message detail
     */
    private function getGmailMessageDetail($accessToken, $messageId)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}");

            if (!$response->successful()) {
                return null;
            }

            $message = $response->json();
            $headers = $message['payload']['headers'] ?? [];
            
            $subject = '';
            $from = '';
            $to = '';
            $date = '';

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
                    case 'Date':
                        $date = $header['value'];
                        break;
                }
            }

            // Get email body
            $body = $this->getGmailMessageBody($message['payload']);

            return [
                'id' => $messageId,
                'subject' => $subject,
                'from' => $from,
                'to' => $to,
                'date' => $date,
                'body' => $body,
                'provider' => 'gmail',
                'thread_id' => $message['threadId'] ?? null
            ];

        } catch (\Exception $e) {
            Log::error('Failed to get Gmail message detail', [
                'error' => $e->getMessage(),
                'message_id' => $messageId
            ]);
            return null;
        }
    }

    /**
     * Extract body from Gmail message payload
     */
    private function getGmailMessageBody($payload)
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
     * Fetch Outlook emails by subject
     */
    private function fetchOutlookEmailsBySubject($accessToken, $subject, $limit = 20)
    {
        try {
            $filter = "subject eq '" . addslashes($subject) . "'";
            
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
            ])->get('https://graph.microsoft.com/v1.0/me/messages', [
                '$filter' => $filter,
                '$top' => $limit,
                '$orderby' => 'receivedDateTime desc'
            ]);

            if (!$response->successful()) {
                return [];
            }

            $messages = $response->json()['value'] ?? [];
            $emails = [];

            foreach ($messages as $message) {
                $emails[] = [
                    'id' => $message['id'],
                    'subject' => $message['subject'],
                    'from' => $message['from']['emailAddress']['address'] ?? '',
                    'to' => implode(', ', array_map(function($recipient) {
                        return $recipient['emailAddress']['address'];
                    }, $message['toRecipients'] ?? [])),
                    'date' => $message['receivedDateTime'],
                    'body' => $message['body']['content'] ?? '',
                    'provider' => 'outlook',
                    'conversation_id' => $message['conversationId'] ?? null
                ];
            }

            return $emails;
        } catch (\Exception $e) {
            Log::error('Failed to fetch Outlook emails by subject', [
                'error' => $e->getMessage(),
                'subject' => $subject
            ]);
            return [];
        }
    }

    /**
     * Check if Gmail token is expired
     */
    private function isGmailTokenExpired()
    {
        $expiresAt = Integration::getValue(Integration::PROVIDER_GMAIL, 'expires_at');
        
        if (!$expiresAt) {
            return true;
        }

        return now()->isAfter(\Carbon\Carbon::parse($expiresAt));
    }

    /**
     * Check if Outlook token is expired
     */
    private function isOutlookTokenExpired()
    {
        $expiresAt = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'expires_at');
        
        if (!$expiresAt) {
            return true;
        }

        return now()->isAfter(\Carbon\Carbon::parse($expiresAt));
    }

    /**
     * Refresh Gmail token
     */
    private function refreshGmailToken()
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

    /**
     * Refresh Outlook token
     */
    private function refreshOutlookToken()
    {
        try {
            $refreshToken = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'refresh_token');
            
            if (!$refreshToken) {
                return false;
            }

            $response = Http::asForm()->post('https://login.microsoftonline.com/common/oauth2/v2.0/token', [
                'client_id' => config('services.microsoft_email.client_id'),
                'client_secret' => config('services.microsoft_email.client_secret'),
                'refresh_token' => $refreshToken,
                'grant_type' => 'refresh_token',
                'scope' => 'https://graph.microsoft.com/mail.read'
            ]);

            if ($response->successful()) {
                $data = $response->json();
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'access_token', $data['access_token']);
                Integration::setValue(Integration::PROVIDER_OUTLOOK, 'expires_at', now()->addSeconds($data['expires_in'])->toISOString());
                return true;
            }

            return false;
        } catch (\Exception $e) {
            Log::error('Failed to refresh Outlook token', ['error' => $e->getMessage()]);
            return false;
        }
    }

    /**
     * Get integration status
     */
    public function getStatus()
    {
        try {
            $gmailStatus = Integration::getValue(Integration::PROVIDER_GMAIL, 'status');
            $outlookStatus = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'status');
            
            $gmailEmail = Integration::getValue(Integration::PROVIDER_GMAIL, 'email');
            $outlookEmail = Integration::getValue(Integration::PROVIDER_OUTLOOK, 'email');

            return apiResponse(200, 'Integration status retrieved', [
                'gmail' => [
                    'connected' => $gmailStatus === 'connected',
                    'email' => $gmailEmail,
                    'connected_at' => Integration::getValue(Integration::PROVIDER_GMAIL, 'connected_at')
                ],
                'outlook' => [
                    'connected' => $outlookStatus === 'connected',
                    'email' => $outlookEmail,
                    'connected_at' => Integration::getValue(Integration::PROVIDER_OUTLOOK, 'connected_at')
                ]
            ]);
        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to get integration status', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Disconnect Gmail
     */
    public function disconnectGmail()
    {
        try {
            // Clear Gmail integration data
            $keys = ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'email', 'name', 'connected_at', 'status'];
            
            foreach ($keys as $key) {
                Integration::where('provider', Integration::PROVIDER_GMAIL)
                    ->where('key', $key)
                    ->delete();
            }

            return apiResponse(200, 'Gmail disconnected successfully');
        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to disconnect Gmail', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Disconnect Outlook
     */
    public function disconnectOutlook()
    {
        try {
            // Clear Outlook integration data
            $keys = ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'email', 'name', 'connected_at', 'status'];
            
            foreach ($keys as $key) {
                Integration::where('provider', Integration::PROVIDER_OUTLOOK)
                    ->where('key', $key)
                    ->delete();
            }

            return apiResponse(200, 'Outlook disconnected successfully');
        } catch (\Exception $e) {
            return apiResponse(500, 'Failed to disconnect Outlook', [
                'error' => $e->getMessage()
            ]);
        }
    }
}