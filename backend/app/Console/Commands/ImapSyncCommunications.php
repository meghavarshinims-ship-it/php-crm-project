<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant\Integration;
use App\Models\Tenant\EmailLog;
use App\Models\Company;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Employee;
use App\Services\TenantService;
use Illuminate\Support\Facades\Log;
use Webklex\PHPIMAP\ClientManager;
use Webklex\PHPIMAP\Client;

class ImapSyncCommunications extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'imap:sync-communications 
                            {--tenant= : Specific tenant ID}
                            {--limit=50 : Limit emails to fetch}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Sync IMAP emails and map replies to existing email logs';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $tenantService = app(TenantService::class);
        $tenantId = $this->option('tenant');
        $limit = $this->option('limit');

        $tenants = $tenantId 
            ? Company::where('id', $tenantId)->get() 
            : Company::all();

        foreach ($tenants as $company) {
            $this->info("Processing Tenant: {$company->name} ({$company->id})");
            
            try {
                // Switch database connection
                \DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                \DB::reconnect('tenant');

                $this->processTenant($limit);

            } catch (\Exception $e) {
                $this->error("Failed to process tenant {$company->id}: " . $e->getMessage());
                Log::error("IMAP Sync Failed for Tenant {$company->id}", ['error' => $e->getMessage()]);
            }
        }

        return 0;
    }

    private function processTenant($limit)
    {
        // Check if account_identifier column exists to avoid errors
        $hasAccountIdentifier = \Schema::connection('tenant')->hasColumn('integrations', 'account_identifier');

        $query = Integration::query();
        
        if ($hasAccountIdentifier) {
            $query->where(function($q) {
                $q->whereIn('account_identifier', ['imap', 'imap_smtp'])
                  ->orWhereIn('provider', ['imap', 'imap_smtp']);
            });
        } else {
             $query->whereIn('provider', ['imap', 'imap_smtp']);
        }

        $integrations = $query->get();

        if ($integrations->isEmpty()) {
            $this->info("No IMAP integrations found for this tenant.");
            return;
        }

        foreach ($integrations as $integration) {
            $this->info("Syncing integration ID: {$integration->id} ({$integration->connected_account})");
            $this->syncIntegration($integration, $limit);
        }
    }

    private function syncIntegration($integration, $limit)
    {
        // ... (configuration loading usually same, but let's recap briefly if needed or just replace the loop content)
        // To be safe, I'm replacing the whole method to inject logs deeply.
        
        $config = json_decode($integration->value, true);
        
        if (!$config || !isset($config['imap_host'])) {
            $this->error("Invalid configuration for integration {$integration->id}");
            return;
        }

        $host = $config['imap_host'];
        $port = $config['imap_port'];
        $user = $config['imap_username'];
        $pass = $config['imap_password'];
        $encryption = $config['imap_encryption'] ?? 'ssl'; 

        $ssl = '/novalidate-cert';
        if ($encryption === 'ssl') {
            $ssl = '/ssl/novalidate-cert';
        } else if ($encryption === 'tls') {
            $ssl = '/tls/novalidate-cert';
        }

        $serverString = "{" . $host . ":" . $port . "/imap" . $ssl . "}INBOX";

        try {
            $mbox = @imap_open($serverString, $user, $pass);
        } catch (\Exception $e) {
            $this->error("IMAP Connection failed: " . $e->getMessage());
            return;
        }

        if (!$mbox) {
            $this->error("Could not connect to IMAP: " . imap_last_error());
            return;
        }

        $this->info("Connected to IMAP: $user");

        $numMessages = imap_num_msg($mbox);
        $start = max(1, $numMessages - $limit + 1);
        
        $this->info("Fetching messages from $start to $numMessages");

        for ($i = $numMessages; $i >= $start; $i--) {
            $header = imap_headerinfo($mbox, $i);
            
            if (!$header) continue;

            $messageId = $header->message_id ?? null;
            $inReplyTo = $header->in_reply_to ?? null;
            $references = $header->references ?? null;
            $subject = $header->subject ?? '(No Subject)';
            $fromEmail = $header->from[0]->mailbox . "@" . $header->from[0]->host;
            $date = date('Y-m-d H:i:s', $header->udate);

            // Clean IDs
            $messageId = trim($messageId, '<>');
            $inReplyTo = trim($inReplyTo, '<>');
            $references = trim($references ?? '');

            // Decode Subject
            $elements = imap_mime_header_decode($subject);
            $decodedSubject = '';
            foreach ($elements as $element) {
                $decodedSubject .= $element->text;
            }

            // Remove [Bracketed Text] prefix if present (common in automated mails)
            $decodedSubject = preg_replace('/^\[.*?\]\s*/', '', $decodedSubject);

            // Filter: Block System/Automated Emails
            $systemSenders = ['cpanel', 'no-reply', 'noreply', 'mailer-daemon', 'postmaster'];
            $fromUser = strtolower($header->from[0]->mailbox);
            if (in_array($fromUser, $systemSenders) || stripos($decodedSubject, 'Client configuration settings') !== false) {
                 $logMsg = "Processing: $decodedSubject | MsgID: $messageId";
                 $this->info($logMsg);
                 file_put_contents('imap_debug.log', $logMsg . " -> SKIPPED (System/Automated Email from $fromEmail)" . PHP_EOL, FILE_APPEND);
                 continue;
            }

            // Filter: Ensure the email is actually TO the connected account
            // This prevents importing spam or irrelevant mails if using a catch-all or alias
            $connectedEmail = strtolower(trim($integration->connected_account));
            $isRelevant = false;
            
            // Check TO addresses
            if (isset($header->to)) {
                foreach ($header->to as $toObj) {
                    $addr = strtolower($toObj->mailbox . '@' . $toObj->host);
                    if ($addr === $connectedEmail) {
                        $isRelevant = true;
                        break;
                    }
                }
            }
            
            // Check CC addresses (optional, but good practice if cc'd)
            if (!$isRelevant && isset($header->cc)) {
                foreach ($header->cc as $ccObj) {
                    $addr = strtolower($ccObj->mailbox . '@' . $ccObj->host);
                    if ($addr === $connectedEmail) {
                        $isRelevant = true;
                        break;
                    }
                }
            }

            if (!$isRelevant) {
                 $logMsg = "Processing: $decodedSubject | MsgID: $messageId"; 
                 $this->info($logMsg);
                 file_put_contents('imap_debug.log', $logMsg . " -> SKIPPED (Not addressed to $connectedEmail)" . PHP_EOL, FILE_APPEND);
                 continue;
            }

            $logMsg = "Processing: $decodedSubject | MsgID: $messageId | InReplyTo: $inReplyTo | Refs: $references";
            $this->info($logMsg);
            file_put_contents('imap_debug.log', $logMsg . PHP_EOL, FILE_APPEND);
            
            // Check if existing (including deleted)
            $existingLog = EmailLog::withTrashed()->where(function($q) use ($messageId) {
                $q->where('message_id', $messageId)
                  ->orWhere('message_id', "<$messageId>");
            })->first();

            if ($existingLog) {
                file_put_contents('imap_debug.log', "  -> Already exists (ID: {$existingLog->id}). Skipping." . PHP_EOL, FILE_APPEND);
                continue; 
            }

            // Match Parent
            $parentLog = null;
            
            if ($inReplyTo) {
                $parentLog = EmailLog::withTrashed()->where(function($q) use ($inReplyTo) {
                    $q->where('message_id', $inReplyTo)
                      ->orWhere('message_id', "<$inReplyTo>");
                })->first();
                
                if ($parentLog) file_put_contents('imap_debug.log', "  -> Matched via In-Reply-To ($inReplyTo)" . PHP_EOL, FILE_APPEND);
            }

            if (!$parentLog && $references) {
                $refIds = preg_split('/\s+/', $references);
                foreach ($refIds as $refId) {
                    $cleanRefId = trim($refId, '<>');
                    if (empty($cleanRefId)) continue;
                    
                    $parentLog = EmailLog::withTrashed()->where(function($q) use ($cleanRefId) {
                        $q->where('message_id', $cleanRefId)
                          ->orWhere('message_id', "<$cleanRefId>");
                    })->first();
                    
                    if ($parentLog) {
                        file_put_contents('imap_debug.log', "  -> Matched via References: $cleanRefId" . PHP_EOL, FILE_APPEND);
                        break;
                    }
                }
            }

            // Fallback to Subject Match
            if (!$parentLog) {
                 $cleanSubject = preg_replace('/^(Re|Fwd|Fw):\s*/i', '', trim($decodedSubject));
                 $parentLog = EmailLog::withTrashed()
                    ->where(function($q) use ($cleanSubject) {
                        $q->where('subject', $cleanSubject)
                          ->orWhere('subject', 'Re: ' . $cleanSubject);
                    })
                    ->orderBy('id', 'desc')
                    ->first();
                 if ($parentLog) file_put_contents('imap_debug.log', "  -> Matched via Subject: $cleanSubject" . PHP_EOL, FILE_APPEND);
            }

            // Check if parent is deleted
            if ($parentLog && $parentLog->trashed()) {
                $logMsg = "  -> Parent matched but DELETED (ID: {$parentLog->id}). Skipping.";
                $this->info($logMsg);
                file_put_contents('imap_debug.log', $logMsg . PHP_EOL, FILE_APPEND);
                continue; 
            }

            // Create Log regardless of match (orphaned if no parent)
            $this->info(($parentLog ? "FOUND REPLY" : "NEW UNMATCHED") . ": $decodedSubject");
            file_put_contents('imap_debug.log', ($parentLog ? "FOUND REPLY" : "NEW UNMATCHED") . ": Identifier" . PHP_EOL, FILE_APPEND);
                
            $body = $this->getBody($mbox, $i);

            $newLog = new EmailLog();
            // If parent found, inherit; else try to guess or defaults
            // $newLog->company_id = $parentLog ? $parentLog->company_id : $company->id;
            $newLog->contact_id = $parentLog ? $parentLog->contact_id : null;
            $newLog->agent_id = $parentLog ? $parentLog->agent_id : null;
            
            // $newLog->from_email = $fromEmail;
            $newLog->connected_email = $integration->connected_account; 

            $newLog->to_email = $integration->connected_account; 
            $newLog->subject = $decodedSubject; // Use decoded!
            $newLog->body = $body ?: '(No Content)';
            $newLog->message_id = "<$messageId>"; 
            $newLog->received_at = $date;
            $newLog->status = EmailLog::STATUS_RECEIVED;
            $newLog->provider = 'imap_smtp';
            $newLog->is_read = false;

            if ($parentLog) {
                $newLog->in_reply_to = $parentLog->message_id;
                $newLog->parent_id = $parentLog->id;
                $newLog->thread_id = $parentLog->thread_id;
            } else {
                 // Start new thread
                 $newLog->thread_id = (string) \Illuminate\Support\Str::uuid();
            }
            
            if (!$newLog->contact_id) {
                    $contact = Contact::where('email', $fromEmail)->first();
                    if ($contact) $newLog->contact_id = $contact->id;
            }

            $newLog->save();
            $this->info("Saved ID: {$newLog->id}");
            file_put_contents('imap_debug.log', "Saved ID: {$newLog->id}" . PHP_EOL, FILE_APPEND);
            
            /*
            if ($parentLog) {
                 // ... (Previous logic merged above)
            } else {
                 file_put_contents('imap_debug.log', "  -> No parent match found." . PHP_EOL, FILE_APPEND);
            }
            */
        }

        imap_close($mbox);
    }
    
    private function getBody($mbox, $msgNumber)
    {
        $structure = imap_fetchstructure($mbox, $msgNumber);
        
        if (isset($structure->parts) && count($structure->parts)) {
            // Multipart
            // Try to find HTML part
            foreach ($structure->parts as $i => $part) {
                if ($part->subtype == 'HTML') {
                    return $this->getPart($mbox, $msgNumber, $part, $i + 1);
                }
            }
            // Fallback to PLAIN
             foreach ($structure->parts as $i => $part) {
                if ($part->subtype == 'PLAIN') {
                    return $this->getPart($mbox, $msgNumber, $part, $i + 1);
                }
            }
        } else {
            // Single part
            return $this->getPart($mbox, $msgNumber, $structure, 1);
        }
        
        return '';
    }

    private function getPart($mbox, $msgNumber, $partStructure, $partNumber)
    {
        $data = ($partNumber) ? imap_fetchbody($mbox, $msgNumber, $partNumber) : imap_body($mbox, $msgNumber);

        if ($partStructure->encoding == 4) {
            $data = quoted_printable_decode($data);
        } elseif ($partStructure->encoding == 3) {
            $data = base64_decode($data);
        }

        // Convert to UTF-8 if needed
        return mb_convert_encoding($data, 'UTF-8', 'auto');
    }
}
