<?php

namespace App\Services;

use App\Interfaces\LeadServiceInterface;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Models\Tenant\Employee;
use App\Models\Tenant\LeadSource;
use App\Models\Tenant\Note;
use App\Models\Tenant\Tag;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use OwenIt\Auditing\Models\Audit;

class GmailLeadService implements LeadServiceInterface
{
    private $employeeId;
    private $accessToken;
    private $markAsRead = true;
    private $tokenService;

    public function __construct($employeeId = null)
    {
        $this->tokenService = new TokenService();
        
        if ($employeeId) {
            $this->employeeId = $employeeId;
        } else {
            $this->employeeId = $this->findEmployeeWithGmailIntegration();
        }

        if (!$this->employeeId) {
            throw new \Exception('No employee with Gmail integration found');
        }

        $this->accessToken = $this->getAccessToken();
    }

    public function setMarkAsRead($markAsRead)
    {
        $this->markAsRead = $markAsRead;
        return $this;
    }

    public function fetchLeads()
    {
        $leads = [];
        
        try {
            Log::info('Starting Gmail lead fetch', ['employee_id' => $this->employeeId]);

            // Search for unread emails that might be leads
            //$searchQuery = 'is:unread (subject:"contact" OR subject:"lead" OR subject:"inquiry" OR subject:"form" OR subject:"quote" OR subject:"request")';
            $searchQuery = 'is:unread';
            
            $messagesResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->accessToken,
            ])->get('https://gmail.googleapis.com/gmail/v1/users/me/messages', [
                'q' => $searchQuery,
                'maxResults' => 50,
            ]);

            if (!$messagesResponse->successful()) {
                throw new \Exception('Failed to fetch Gmail messages: ' . $messagesResponse->body());
            }

            $messages = $messagesResponse->json();
            $messageCount = count($messages['messages'] ?? []);
            
            Log::info("Found {$messageCount} potential lead emails", ['employee_id' => $this->employeeId]);

            foreach ($messages['messages'] ?? [] as $message) {
                $leadData = $this->processMessage($message['id']);
                if ($leadData && !empty($leadData['email']) && !empty($leadData['name'])) {
                    $contact = $this->createOrUpdateContact($leadData);
                    if ($contact) {
                        $leads[] = $contact;
                        //Add Note Lead Added from this Mail - clean and truncate
                        $cleanMessage = $this->htmlToText($leadData['message']);
                        $truncatedMessage = mb_substr($cleanMessage, 0, 5000); // Limit to 5000 chars
                        
                        $note = Note::create([
                            'contact_id'   => $contact->id,
                            'note'         => $truncatedMessage, 
                            'agent_id'     => $this->employeeId, 
                        ]);
                        //$this->createAuditLog($note, 'created', [], $note->toArray());
                        //auditRelationChange($contact, 'created', 'notes', null, 'Note Added', false);
                        if($leadData['comments']){
                            //$noteText = "\n\n---\nUTM DATA\n" . json_encode($leadData['utm']);
                            $cleanComments = mb_substr($leadData['comments'], 0, 5000);
                            $utm_note =Note::create([
                                'contact_id'   => $contact->id,
                                'note'         => $cleanComments, 
                                'agent_id'     => $this->employeeId, 
                            ]);
                            $this->createAuditLog($utm_note, 'created', [], $utm_note->toArray());
                            auditRelationChange($contact, 'created', 'notes', null, 'Note Added', false);
                        }
                        // Mark email as read to avoid processing again
                        if ($this->markAsRead) {
                            $this->markEmailAsRead($message['id']);
                        }
                    }
                }
            }

            $this->updateLastSync();

            Log::info('Gmail leads processed successfully', [
                'employee_id' => $this->employeeId,
                'leads_count' => count($leads),
                'mark_as_read' => $this->markAsRead
            ]);

        } catch (\Exception $e) {
            Log::error('Gmail lead fetch error', [
                'employee_id' => $this->employeeId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }

        return $leads;
    }

    private function processMessage($messageId)
    {
        try {
            $messageResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->accessToken,
            ])->get("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}");

            if (!$messageResponse->successful()) {
                Log::warning('Failed to fetch Gmail message', ['message_id' => $messageId]);
                return null;
            }

            $message = $messageResponse->json();
            
            // Extract headers and body
            $headers = $this->extractHeaders($message);
            $body = $this->extractBody($message);

            return $this->parseEmailData($headers, $body, $messageId);

        } catch (\Exception $e) {
            Log::error('Error processing Gmail message', [
                'message_id' => $messageId,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    private function extractHeaders($message)
    {
        $headers = [];
        foreach ($message['payload']['headers'] ?? [] as $header) {
            $headers[strtolower($header['name'])] = $header['value'];
        }
        return $headers;
    }

    private function extractBody(array $message): string
    {
        return $this->getPartBody($message['payload']);
    }
 
    private function getPartBody(array $part): string
    {
        // Prefer HTML
        if (
            isset($part['mimeType'], $part['body']['data']) &&
            $part['mimeType'] === 'text/html'
        ) {
            return $this->decodeBody($part['body']['data']);
        }
    
        // Fallback to plain text
        if (
            isset($part['mimeType'], $part['body']['data']) &&
            $part['mimeType'] === 'text/plain'
        ) {
            return $this->decodeBody($part['body']['data']);
        }
    
        // Recursively search nested parts
        if (isset($part['parts'])) {
            foreach ($part['parts'] as $subPart) {
                $body = $this->getPartBody($subPart);
                if ($body !== '') {
                    return $body;
                }
            }
        }
    
        return '';
    }
 
    private function decodeBody(string $data): string
    {
        // Gmail uses Base64URL encoding
        $data = str_replace(['-', '_'], ['+', '/'], $data);
        return base64_decode($data);
    }

    private function parseEmailData($headers, $body, $messageId)
    {
        $from = $headers['from'] ?? '';
        $subject = $headers['subject'] ?? '';
        
        // Extract all data from body and headers
        $extractedData = $this->extractAllDataFromBody($body, $subject, $headers);
    
        // Extract name and email from "From" header as fallback
        preg_match('/(.*?)<(.+?)>/', $from, $matches);
        $headerName = trim($matches[1] ?? $from);
        $headerEmail = trim($matches[2] ?? '');
    
        // Use extracted data or fallback to header data
        //$name = $extractedData['name'] ?? $headerName ?: 'Unknown';
        $name = $extractedData['name'] ?? null;
        $email = $extractedData['email'] ?? $headerEmail;
    
        // Clean name
        if($name){
            $name = preg_replace('/\s+/', ' ', $name);
            $name = trim($name, ' "\'');
        }
    
        return [
            'name' => $name ?? null,
            'email' => $extractedData['email'] ?? null,
            'phone' => $extractedData['phone'] ?? null,
            'company' => $extractedData['company'] ?? null,
            'message' => $body,
            'subject' => $subject,
            'source' => 'gmail',
            'source_id' => $messageId,
            'agent_id' => $this->employeeId,
            'utm' => $extractedData['utm'] ?? null,
            'comments' => $extractedData['comments'] ?? null,
            'raw_data' => [
                'headers' => $headers,
                'body_preview' => substr($body, 0, 500),
                'extracted_fields' => $extractedData
            ]
        ];
    }

    private function extractAllDataFromBody($body, $subject = '', $headers = [])
    {
        //$content = $body . ' ' . $subject; // Combine body and subject for better extraction
        $content = $this->htmlToText($body);
        return [
            'name' => $this->extractName($content),
            'email' => $this->extractEmail($content),
            'phone' => $this->extractPhone($content),
            'company' => $this->extractCompany($content),
            'budget' => $this->extractBudget($content),
            'location' => $this->extractLocation($content),
            'interest' => $this->extractInterest($content),
            'source' => $this->extractSource($content),
            'requirements' => $this->extractRequirements($content),
            'utm' => $this->extractUtmParameters($content, $headers),
            'comments' => $this->extractComment($content),
        ];
    }
    private function htmlToText($html)
    {
        // Replace <br> and <p> with line breaks
        $html = preg_replace('/<\s*br\s*\/?>/i', "\n", $html);
        $html = preg_replace('/<\s*p[^>]*>/i', "\n", $html);
        $html = preg_replace('/<\/\s*p\s*>/i', "\n", $html);
    
        // Remove all remaining HTML tags
        $text = strip_tags($html);
    
        // Decode HTML entities (&nbsp;, &amp;, etc.)
        $text = html_entity_decode($text, ENT_QUOTES, 'UTF-8');
    
        // Normalize whitespace
        $text = preg_replace('/\r\n?/', "\n", $text);
        $text = preg_replace('/[ \t]+/', ' ', $text);
    
        return trim($text);
    }
    
    private function extractName($content)
    {
        $patterns = [
            // Explicit labels (highest priority)
            '/(?:name|full name|contact name|your name|client name|customer name)[:\s]*([^\n\r<]+)/i',
            '/^name[:\s]*([^\n\r]+)/im',
            
            // Greetings (high priority)
            '/(?:dear|hi|hello|hey)[,\s]+([A-Z][a-z]+(?:[\s\-][A-Z][a-z]+){0,2})/i',
            
            // Salutation patterns
            '/(?:Mr\.?|Ms\.?|Mrs\.?|Dr\.?)[\s]+([A-Z][a-z]+(?:[\s\-][A-Z][a-z]+){0,2})/i',
            
            // From field with name (lower priority)
            '/from[:\s]*([A-Z][a-z]+(?:[\s][A-Z][a-z]+){0,2})(?:\s|$|,)/i',
        ];
    
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $content, $matches)) {
                $name = trim($matches[1]);
    
                // Remove trailing punctuation
                $name = rtrim($name, ',.?!:;');
    
                // Convert all caps to capitalized format
                if (strtoupper($name) === $name) {
                    $name = ucwords(strtolower($name));
                }
    
                if ($this->isValidName($name)) {
                    return $name;
                }
            }
        }
    
        return null;
    }
    

    private function extractEmail($content)
    {
        // System/automated email prefixes to exclude
        $excludedPrefixes = [
            'noreply', 'no-reply', 'no_reply', 'donotreply', 'do-not-reply',
            'mailer-daemon', 'postmaster', 'admin', 'administrator',
            'support', 'help', 'info', 'contact', 'sales', 'marketing',
            'notifications', 'alerts', 'system', 'automated', 'bounce',
            'unsubscribe', 'feedback', 'newsletter', 'news', 'updates'
        ];

        $patterns = [
            // Explicit email labels (highest priority)
            '/(?:email|e-mail|email address|my email|contact email)[:\s]*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i',
            // Reply-to or contact patterns
            '/(?:reply to|reach me at|contact me at)[:\s]*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i',
            // Generic email pattern (lower priority)
            '/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match_all($pattern, $content, $matches)) {
                foreach ($matches[1] as $email) {
                    $email = strtolower(trim($email));
                    
                    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                        continue;
                    }

                    // Check if email starts with excluded prefix
                    $localPart = explode('@', $email)[0];
                    $isExcluded = false;
                    
                    foreach ($excludedPrefixes as $prefix) {
                        if (stripos($localPart, $prefix) === 0) {
                            $isExcluded = true;
                            break;
                        }
                    }

                    if (!$isExcluded) {
                        return $email;
                    }
                }
            }
        }
        
        return null;
    }

    private function extractPhone($content)
    {
        $patterns = [
            // Explicit phone labels (highest priority)
            '/(?:phone|tel|mobile|telephone|contact number|mobile no|cell|ph)[:\s\.]*([+]?[\d\s\-().]{10,20})/i',
            '/(?:call me at|reach me at|contact me at|call|ring)[:\s]*([+]?[\d\s\-().]{10,20})/i',
            // US format: (123) 456-7890 or 123-456-7890
            '/\b(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})\b/',
            // International format: +1 123 456 7890
            '/\b(\+\d{1,3}[-.\s]?\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{3,4})\b/',
            // 10-digit number with optional country code
            '/\b(\+?\d{10,14})\b/',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $content, $matches)) {
                $phone = preg_replace('/[^\d+]/', '', $matches[1]);
                
                // Must be between 10-15 digits
                $digitsOnly = preg_replace('/\D/', '', $phone);
                if (strlen($digitsOnly) >= 10 && strlen($digitsOnly) <= 15) {
                    // Avoid matching dates (year patterns like 2024, 2025)
                    if (!preg_match('/^(19|20)\d{2}/', $digitsOnly)) {
                        return $phone;
                    }
                }
            }
        }
        
        return null;
    }

    private function extractCompany($content)
    {
        $patterns = [
            '/(?:company|organization|firm|business)[:\s]*([^\n\r]+)/i',
            '/at[:\s]*([^\n\r,]+)/i', // "John at Company"
            '/from[:\s]*([^\n\r,]+)/i', // "John from Company"
            '/(?:works at|working at|employed at)[:\s]*([^\n\r,]+)/i',
            '/@([a-zA-Z0-9.-]+)\./i', // Extract domain from email as company
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $content, $matches)) {
                $company = trim($matches[1]);
                if ($this->isValidCompany($company)) {
                    return $company;
                }
            }
        }
        
        return null;
    }

    private function extractBudget($content)
    {
        $patterns = [
            '/(?:budget|price range|budget range|investment)[:\s]*([$\d\s,.-]+)/i',
            '/(?:looking to spend|willing to invest|budget is|budget of)[:\s]*([$\d\s,.-]+)/i',
            '/\$([\d,]+)/', // Direct dollar amounts
            '/([\d,]+)\s*(?:dollars|USD)/i',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $content, $matches)) {
                $budget = trim($matches[1]);
                return $this->cleanBudget($budget);
            }
        }
        
        return null;
    }

    private function extractLocation($content)
    {
        $patterns = [
            '/(?:location|city|area|region)[:\s]*([^\n\r,]+)/i',
            '/(?:based in|located in|living in)[:\s]*([^\n\r,]+)/i',
            '/(?:from|in)[:\s]*([A-Z][a-zA-Z\s]+)/', // Capitalized location names
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $content, $matches)) {
                $location = trim($matches[1]);
                if ($this->isValidLocation($location)) {
                    return $location;
                }
            }
        }
        
        return null;
    }

    private function extractInterest($content)
    {
        $keywords = [
            'interested in' => '/(?:interested in|looking for|wanting)[:\s]*([^\n\r.]+)/i',
            'service interest' => '/(?:need|require|looking for)[\s]+([^\n\r.,!?]+)/i',
            'project type' => '/(?:project|service)[\s]*([^\n\r.,!?]+)/i',
        ];

        foreach ($keywords as $pattern) {
            if (preg_match($pattern, $content, $matches)) {
                $interest = trim($matches[1]);
                if (strlen($interest) > 3) {
                    return $interest;
                }
            }
        }
        
        return null;
    }

    private function extractSource($content)
    {
        $sources = [
            'website' => '/(?:website|online form|contact form)/i',
            'referral' => '/(?:referred by|referral from|recommended by)/i',
            'social media' => '/(?:facebook|instagram|linkedin|twitter|social media)/i',
            'advertisement' => '/(?:ad|advertisement|google ad|facebook ad)/i',
        ];

        foreach ($sources as $source => $pattern) {
            if (preg_match($pattern, $content)) {
                return $source;
            }
        }
        
        return 'email';
    }

    private function extractRequirements($content)
    {
        $patterns = [
            '/(?:requirements|needs|looking for)[:\s]*([^\n\r.]+)/i',
            '/(?:require|need)[\s]+([^\n\r.,!?]+)/i',
            '/(?:must have|should have)[\s]+([^\n\r.,!?]+)/i',
        ];

        $requirements = [];
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $content, $matches)) {
                $requirement = trim($matches[1]);
                if (strlen($requirement) > 5) {
                    $requirements[] = $requirement;
                }
            }
        }
        
        return !empty($requirements) ? implode(', ', $requirements) : null;
    }

    private function extractUtmParameters($content, $headers = [])
    {
        $utm = [
            'utm_source'   => null,
            'utm_medium'   => null,
            'utm_campaign' => null,
            'utm_term'     => null,
            'utm_content'  => null,
            'url'          => null, // base URL without query parameters
        ];
    
        // Method 1: Extract from URLs in content
        $utm = $this->extractUtmFromUrls($content, $utm);
        
        // If no UTM found in URLs, try Method 2: Extract from HTML hidden input fields
        if (!$this->hasUtmData($utm)) {
            $utm = $this->extractUtmFromHiddenFields($content, $utm);
        }
        
        // Method 3: Extract from form data patterns in email body
        if (!$this->hasUtmData($utm)) {
            $utm = $this->extractUtmFromFormData($content, $utm);
        }
        
        // Method 4: Extract from email headers (custom tracking fields)
        if (!$this->hasUtmData($utm)) {
            $utm = $this->extractUtmFromHeaders($headers, $utm);
        }
    
        return $utm;
    }

    private function extractUtmFromUrls($content, $utm)
    {
        // Find all URLs in the message
        preg_match_all('/https?:\/\/[^\s"<>]+/i', $content, $matches);
    
        foreach ($matches[0] as $url) {
            // Save base URL without query parameters
            $baseUrl = strtok($url, '?');
            $utm['url'] = $baseUrl;
    
            // Extract UTM query parameters
            $query = parse_url($url, PHP_URL_QUERY);
            if (!$query) continue;
    
            parse_str($query, $params);
    
            foreach ($utm as $key => $value) {
                if ($key === 'url') continue; // skip the url key
                if (isset($params[$key])) {
                    $utm[$key] = $params[$key];
                }
            }
    
            // Stop after first URL with UTM found
            if ($this->hasUtmData($utm)) {
                break;
            }
        }
    
        return $utm;
    }

    private function extractUtmFromHiddenFields($content, $utm)
    {
        // Extract hidden input field values from HTML forms
        // Pattern: <input type="hidden" name="utm_source" value="google" />
        preg_match_all('/<input\s+type=["\']?hidden["\']?[^>]*name=["\']?(utm_\w+)["\']?[^>]*value=["\']?([^"\'>\s]+)/i', $content, $matches, PREG_SET_ORDER);
        
        foreach ($matches as $match) {
            $fieldName = strtolower($match[1]);
            $fieldValue = $match[2];
            
            if (isset($utm[$fieldName])) {
                $utm[$fieldName] = $fieldValue;
            }
        }
        
        // Alternative pattern for hidden fields with different attribute order
        // Pattern: <input name="utm_source" type="hidden" value="google" />
        preg_match_all('/<input[^>]*name=["\']?(utm_\w+)["\']?[^>]*type=["\']?hidden["\']?[^>]*value=["\']?([^"\'>\s]+)/i', $content, $matches, PREG_SET_ORDER);
        
        foreach ($matches as $match) {
            $fieldName = strtolower($match[1]);
            $fieldValue = $match[2];
            
            if (isset($utm[$fieldName]) && !$utm[$fieldName]) {
                $utm[$fieldName] = $fieldValue;
            }
        }
        
        return $utm;
    }

    private function extractUtmFromFormData($content, $utm)
    {
        // Extract from form data displayed in email body
        // Patterns like: "utm_source: google" or "utm_source = google"
        $utmFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
        
        foreach ($utmFields as $field) {
            // Pattern: utm_source: value or utm_source=value or utm_source : value
            $pattern = '/' . preg_quote($field, '/') . '\s*[:=]\s*([^\n\r,;\s<>"]+)/i';
            
            if (preg_match($pattern, $content, $matches)) {
                $value = trim($matches[1], '\'"');
                if ($value && !$utm[$field]) {
                    $utm[$field] = $value;
                }
            }
        }
        
        return $utm;
    }

    private function extractUtmFromHeaders($headers, $utm)
    {
        // Custom header mappings for UTM parameters
        // Standard custom headers: X-UTM-*, X-Campaign-*, X-Tracking-*
        $headerMappings = [
            'utm_source'   => ['x-utm-source', 'x-campaign-source', 'x-tracking-source'],
            'utm_medium'   => ['x-utm-medium', 'x-campaign-medium', 'x-tracking-medium'],
            'utm_campaign' => ['x-utm-campaign', 'x-campaign-name', 'x-campaign-id', 'x-tracking-campaign'],
            'utm_term'     => ['x-utm-term', 'x-campaign-term', 'x-tracking-term'],
            'utm_content'  => ['x-utm-content', 'x-campaign-content', 'x-tracking-content'],
        ];
        
        // Extract from headers using defined mappings
        foreach ($headerMappings as $utmKey => $headerNames) {
            // Skip if already found
            if ($utm[$utmKey] !== null) {
                continue;
            }
            
            foreach ($headerNames as $headerName) {
                if (isset($headers[$headerName])) {
                    $value = trim($headers[$headerName]);
                    if ($value) {
                        $utm[$utmKey] = $value;
                        Log::debug('Extracted UTM from header', [
                            'utm_key' => $utmKey,
                            'header_name' => $headerName,
                            'value' => $value
                        ]);
                        break;
                    }
                }
            }
        }
        
        // Check for custom tracking ID in headers that might help identify campaign
        $customTrackingHeaders = [
            'x-tracking-id', 'x-campaign-tracking-id', 'x-lead-source',
            'x-campaign-id', 'x-reference-id', 'x-correlation-id'
        ];
        
        foreach ($customTrackingHeaders as $headerName) {
            if (isset($headers[$headerName]) && !$utm['utm_campaign']) {
                $value = trim($headers[$headerName]);
                if ($value) {
                    // Use as campaign if not already set
                    $utm['utm_campaign'] = $value;
                    Log::debug('Extracted campaign from tracking header', [
                        'header_name' => $headerName,
                        'value' => $value
                    ]);
                    break;
                }
            }
        }
        
        // Extract URL from headers if present (e.g., List-Unsubscribe, from domain)
        if (!$utm['url'] && isset($headers['list-unsubscribe'])) {
            if (preg_match('/<(https?:\/\/[^>]+)>/i', $headers['list-unsubscribe'], $matches)) {
                $baseUrl = strtok($matches[1], '?');
                $utm['url'] = $baseUrl;
            }
        }
        
        return $utm;
    }

    private function hasUtmData($utm)
    {
        // Check if at least one UTM parameter is filled (excluding 'url')
        foreach ($utm as $key => $value) {
            if ($key !== 'url' && $value !== null) {
                return true;
            }
        }
        return false;
    }
    
    private function extractComment($text)
    {
        // 1. Convert HTML to plain text (keeps line breaks)
        $clean = $this->htmlToText($text);

        // 2. Try to extract explicitly labeled message/comment fields
        $labelPattern = '/(?:message|comments?|your message|enquiry|inquiry)\s*[:\-]\s*(.+)/is';
        if (preg_match($labelPattern, $clean, $matches)) {
            return trim($matches[1]);
        }

        // 3. Fallback: take the longest paragraph (most likely the message)
        $paragraphs = preg_split("/\n{2,}/", $clean); // split on blank lines
        $longest = '';
        foreach ($paragraphs as $p) {
            if (strlen(trim($p)) > strlen($longest)) {
                $longest = trim($p);
            }
        }

        return $longest;
    }

    // Validation helper methods
    private function isValidName($name)
    {
        if (empty($name) || strlen($name) < 2 || strlen($name) > 100) {
            return false;
        }
    
        // Only letters, spaces, hyphens, apostrophes
        if (!preg_match("/^[a-zA-Z][a-zA-Z\s\-\']+$/", $name)) {
            return false;
        }
    
        // Common words that should NOT be names
        $exclusions = [
            // Generic
            'unknown', 'n/a', 'none', 'null', 'test', 'testing', 'sample',
            // Document/UI words
            'document', 'delete', 'deleted', 'void', 'help', 'click', 'here',
            'website', 'please', 'thank', 'thanks', 'regards', 'sincerely',
            // Common email words
            'unsubscribe', 'subscribe', 'view', 'browser', 'email', 'mail',
            'inbox', 'message', 'subject', 'sent', 'received', 'forward',
            // Action words
            'submit', 'cancel', 'confirm', 'verify', 'update', 'download',
            'read', 'more', 'learn', 'contact', 'support', 'admin',
            // Time words
            'today', 'tomorrow', 'monday', 'tuesday', 'wednesday', 'thursday',
            'friday', 'saturday', 'sunday', 'january', 'february', 'march',
            // Common false positives
            'home', 'property', 'properties', 'house', 'listing', 'real',
            'estate', 'inquiry', 'enquiry', 'form', 'lead', 'customer',
        ];
    
        $nameLower = strtolower($name);
        foreach ($exclusions as $word) {
            if ($nameLower === $word || stripos($nameLower, $word) === 0) {
                return false;
            }
        }

        // Name should have at least one vowel
        if (!preg_match('/[aeiouAEIOU]/', $name)) {
            return false;
        }
    
        return true;
    }
    

    private function isValidCompany($company)
    {
        if (empty($company) || strlen($company) < 2) {
            return false;
        }
        
        // Common false positives
        $exclusions = ['unknown', 'n/a', 'none', 'null', 'test', 'company'];
        if (in_array(strtolower($company), $exclusions)) {
            return false;
        }
        
        return true;
    }

    private function isValidLocation($location)
    {
        if (empty($location) || strlen($location) < 2) {
            return false;
        }
        
        // Should contain mostly letters and possibly spaces
        if (preg_match('/^[a-zA-Z\s]+$/', $location)) {
            return true;
        }
        
        return false;
    }

    private function cleanBudget($budget)
    {
        // Remove extra spaces and clean up budget format
        $budget = trim($budget);
        $budget = preg_replace('/\s+/', ' ', $budget);
        
        // Ensure dollar sign is at the beginning
        if (strpos($budget, '$') !== 0 && strpos($budget, '$') !== false) {
            $budget = '$' . str_replace('$', '', $budget);
        }
        
        return $budget;
    }

    private function markEmailAsRead($messageId)
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->accessToken,
                'Content-Type' => 'application/json',
            ])->post("https://gmail.googleapis.com/gmail/v1/users/me/messages/{$messageId}/modify", [
                'removeLabelIds' => ['UNREAD']
            ]);

            if ($response->successful()) {
                Log::debug('Marked email as read', ['message_id' => $messageId]);
            } else {
                Log::warning('Failed to mark email as read', [
                    'message_id' => $messageId,
                    'response' => $response->json()
                ]);
            }
        } catch (\Exception $e) {
            Log::error('Error marking email as read', [
                'message_id' => $messageId,
                'error' => $e->getMessage()
            ]);
        }
    }

    private function createOrUpdateContact(array $leadData)
    {
        try {
            // Find existing contact by email or create new one
            $contact = Contact::where('email', $leadData['email'])->first();

            $contactData = $this->prepareContactData($leadData);

            if ($contact) {
                // Update existing contact but preserve some fields
                $preservedFields = ['created_at', 'id', 'agent_assign_date'];
                foreach ($preservedFields as $field) {
                    if (isset($contact->$field)) {
                        $contactData[$field] = $contact->$field;
                    }
                }
                $oldData = $contact->toArray();
                $contact->update($contactData);
                try {
                    app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Updated', 'Contact', $contact->id);
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Contact Updated Email Trigger failed: ' . $e->getMessage());
                }
                $contact->tags()->sync($contactData['tag_id']);
                $action = 'updated';
                $this->createAuditLog($contact, 'updated', $oldData, $contact->toArray());
            } else {
                // Create new contact
                $contact = Contact::create($contactData);
                try {
                    app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Created', 'Contact', $contact->id);
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Contact Created Email Trigger failed: ' . $e->getMessage());
                }
                $contact->tags()->sync($contactData['tag_id']);
                $action = 'created';
                $this->createAuditLog($contact, 'created', [], $contact->toArray());
            }

            Log::info("Contact {$action} from Gmail lead", [
                'contact_id' => $contact->id,
                'email' => $leadData['email'],
                'source' => $leadData['source'],
                'employee_id' => $this->employeeId
            ]);

            return $contact;

        } catch (\Exception $e) {
            Log::error('Failed to create/update contact from Gmail lead', [
                'email' => $leadData['email'] ?? 'unknown',
                'error' => $e->getMessage(),
                'lead_data' => $leadData
            ]);
            return null;
        }
    }

    private function prepareContactData(array $leadData)
    {

        $utm = $leadData['utm'] ?? [];
    
        $sourceId = $this->getOrCreateLeadSource($leadData['source']);
        $tagId = ($utm['utm_campaign'])
                    ? $this->getOrCreateTag($utm['utm_campaign'])
                    : $this->getOrCreateTag("Website Form");
        $fullName = trim($leadData['name']);
    
        $nameParts = explode(' ', $fullName, 2);
    
        $firstName = $nameParts[0];
        $lastName  = $nameParts[1] ?? '';
    
        return [
            'first_name'       => $firstName,
            'last_name'        => $lastName,
            'full_name'        => $fullName,
            'email'            => $leadData['email'],
            'phone_no'         => $leadData['phone'],
            'source_id'        => $sourceId,
            'source'           => $leadData['source'],
            'tag_id'           => $tagId,
            'agent_id'         => $leadData['agent_id'],
            'message'          => $leadData['message'],
            'last_contacted_at'=> now(),
            'created_at'       => now(),
            'updated_at'       => now(),
    
            'utm_source'       => $utm['utm_source'] ?? null,
            'utm_medium'       => $utm['utm_medium'] ?? null,
            'utm_campaign'     => $utm['utm_campaign'] ?? null,
            'utm_term'         => $utm['utm_term'] ?? null,
            'utm_content'      => $utm['utm_content'] ?? null,
    
            'utm_url'              => $utm['url'] ?? null,
        ];
    }
    

    private function getOrCreateLeadSource($sourceName)
    {
        $source = LeadSource::where('name', $sourceName)->first();

        if (!$source) {
            $source = LeadSource::create([
                'name' => $sourceName,
                'description' => 'Automatically created from email integration',
                'is_active' => true
            ]);
            
            Log::info('Created new lead source', ['source_id' => $source->id, 'name' => $sourceName]);
        }

        return $source->id;
    }

    private function getOrCreateTag($tagName){
        $tag = Tag::where('name', $tagName)->first();
        if (!$tag) {
            $tag = Tag::create([
                'name' => $tagName,
                'record_status' => 1
            ]);
        }
        return $tag->id;
    }

    private function findEmployeeWithGmailIntegration()
    {
        $gmailIntegrations = Integration::where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', 'status')
            ->where('value', 'connected')
            ->get();

        foreach ($gmailIntegrations as $integration) {
            $employeeId = $integration->master_id;
            $employee = Employee::find($employeeId);
            if ($employee) {
                Log::info('Found employee with Gmail integration', [
                    'employee_id' => $employeeId,
                    'employee_name' => $employee->first_name . ' ' . $employee->last_name
                ]);
                return $employeeId;
            }
        }

        Log::warning('No employees found with connected Gmail integration');
        return null;
    }

    /**
     * Get Gmail access token using TokenService - SIMPLIFIED
     */
    private function getAccessToken()
    {
        $accessToken = $this->tokenService->getValidAccessToken($this->employeeId, Integration::PROVIDER_GMAIL);

        if (!$accessToken) {
            Log::error('Failed to get valid Gmail access token', ['employee_id' => $this->employeeId]);
            throw new \Exception('Failed to get valid Gmail access token. Please check your Gmail integration.');
        }

        Log::info('Using valid Gmail access token via TokenService', ['employee_id' => $this->employeeId]);
        return $accessToken;
    }

    private function updateLastSync()
    {
        Integration::updateOrCreate(
            [
                'provider' => Integration::PROVIDER_GMAIL,
                'key' => 'last_sync_at',
                'master_id' => $this->employeeId,
            ],
            ['value' => now()->toDateTimeString()]
        );

        Log::debug('Updated last sync time for Gmail', ['employee_id' => $this->employeeId]);
    }

    public function processLead(array $leadData)
    {
        return $this->createOrUpdateContact($leadData);
    }

    protected function createAuditLog($auditable, $event, $oldValues = [], $newValues = [])
    {
        try {
            // Get employee details for audit
            $employee = Employee::find($this->employeeId);
            
            $auditData = [
                'auditable_type' => get_class($auditable),
                'auditable_id' => $auditable->id,
                'event' => $event,
                'user_type' => 'App\Models\Tenant\Employee',
                'user_id' => $this->employeeId,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'url' => 'cron-job',
                'ip_address' => '127.0.0.1',
                'user_agent' => 'Lead Fetch From Gmail',
                'tags' => 'email-lead-import',
                'created_at' => now(),
                'updated_at' => now(),
            ];

            // Create audit record
            Audit::create($auditData);

            Log::debug('Audit log created for contact', [
                'contact_id' => $auditable->id,
                'event' => $event,
                'employee_id' => $this->employeeId
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to create audit log', [
                'error' => $e->getMessage(),
                'contact_id' => $auditable->id ?? 'unknown'
            ]);
        }
    }
}
