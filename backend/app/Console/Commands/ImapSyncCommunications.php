<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant\Integration;
use App\Models\Tenant\EmailLog;
use App\Models\Company;
use App\Models\Tenant\Contact;
use App\Services\TenantService;
use Illuminate\Support\Facades\Log;

class ImapSyncCommunications extends Command
{
    protected $signature = 'imap:sync-communications 
                            {--tenant= : Specific tenant ID}
                            {--limit=50 : Limit emails to fetch}';

    protected $description = 'Universal IMAP sync (Gmail, Zoho, Outlook, Yahoo, cPanel, Custom IMAP)';

    public function handle()
    {
        $tenantService = app(TenantService::class);
        $tenantId = $this->option('tenant');
        $limit = (int)$this->option('limit');

        $tenants = $tenantId
            ? Company::where('id', $tenantId)->get()
            : Company::all();

        foreach ($tenants as $company) {
            try {
                \DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                \DB::reconnect('tenant');

                $this->processTenant($limit);

            } catch (\Throwable $e) {
                Log::error('IMAP tenant failed', [
                    'tenant_id' => $company->id,
                    'error' => $e->getMessage()
                ]);
            }
        }

        return 0;
    }

    private function processTenant(int $limit)
    {
        // 1. Get custom IMAP integrations (unique by email to prevent double-processing)
        $integrations = Integration::where('provider', 'imap_smtp')
            ->get()
            ->unique('connected_account'); // <--- Prevent Duplicates

        foreach ($integrations as $integration) {
            $config = json_decode($integration->value, true);
            $status = $config['status'] ?? 'active';

            if (strtolower($status) !== 'active') {
                // $this->info("Skipping inactive integration: {$integration->connected_account}");
                continue;
            }
            $this->info("Syncing: {$integration->connected_account}");
            $this->syncIntegration($integration, $limit);
        }
    }

    private function syncIntegration($integration, int $limit)
    {
        $config = json_decode($integration->value, true);
        if (!$config) {
            $this->error("Invalid config for {$integration->connected_account}");
            return;
        }

        $mailbox = $this->connectImap($config, $integration->connected_account);
        if (!$mailbox) return;

        try {
            $uids = imap_search($mailbox, 'ALL', SE_UID);
            if (!$uids) {
                $this->info("No messages found via imap_search.");
                if ($err = imap_last_error()) $this->error("IMAP Search Error: $err");
                return;
            }

            rsort($uids);
            $uids = array_slice($uids, 0, $limit);

            $this->info("Processing " . count($uids) . " recent messages...");

            foreach ($uids as $uid) {
                $header = imap_rfc822_parse_headers(
                    imap_fetchheader($mailbox, $uid, FT_UID)
                );

                $messageId = $this->normalizeMessageId($header->message_id ?? null);
                if (!$messageId) continue;

                $cleanMessageId = trim($messageId, '<> ');
                
                // Robust Duplicate Check (Wrapped & Unwrapped)
                $exists = EmailLog::withTrashed()->where(function($q) use ($messageId, $cleanMessageId) {
                    $q->where('message_id', $messageId)
                      ->orWhere('message_id', $cleanMessageId)
                      ->orWhere('message_id', '<' . $cleanMessageId . '>');
                })->exists();

                if ($exists) {
                     $this->info("Skipping existing: $messageId");
                    continue;
                }

                if (!$this->isAddressedToUs($header, $integration->connected_account)) {
                    $this->info("Skipping: Not addressed to us ($messageId)");
                    continue;
                }

                $inReplyTo = $this->normalizeMessageId($header->in_reply_to ?? null);
                $parentLog = $this->findParent($inReplyTo, $header->references ?? null, $header);

                if (!$parentLog || $parentLog->trashed()) {
                     $this->info("Skipping: No valid parent found (Strict Reply-Only) - MsgID: $messageId");
                     $this->info("   -> Subject: " . ($this->decodeSubject($header->subject ?? 'NULL')));
                     $this->info("   -> In-Reply-To: " . ($inReplyTo ?? 'NULL'));
                     $this->info("   -> References: " . ($header->references ?? 'NULL'));
                    continue; // strict reply-only
                }
                
                $this->info("MATCH: ParentID: {$parentLog->id}");

                $body = $this->getBody($mailbox, $uid);

                $log = new EmailLog();
                $log->contact_id = $parentLog->contact_id;
                $log->agent_id = $parentLog->agent_id;
                $log->connected_email = $integration->connected_account;
                
                // User Request: Save SENDER email in to_email column
                $log->to_email = $integration->connected_account; // fallback
                if (isset($header->from[0])) {
                    $log->to_email = strtolower($header->from[0]->mailbox . '@' . $header->from[0]->host);
                }
                
        
                $log->subject = $this->decodeSubject($header->subject ?? '');
                $log->body = $body ?: '(No Content)';
                $log->message_id = $messageId;
                $log->received_at = now();
                $log->status = EmailLog::STATUS_RECEIVED;
                $log->provider = 'imap_smtp';
                $log->in_reply_to = $parentLog->message_id;
                $log->parent_id = $parentLog->id;
                $log->thread_id = $parentLog->thread_id;

                if (!$log->contact_id && isset($header->from[0])) {
                    $from = strtolower($header->from[0]->mailbox . '@' . $header->from[0]->host);
                    if ($contact = Contact::where('email', $from)->first()) {
                        $log->contact_id = $contact->id;
                    }
                }

                $log->save();
                $this->info("Saved ID: {$log->id}");
            }
            
            // Check for general IMAP errors
            if ($errors = imap_errors()) {
                foreach ($errors as $error) {
                    $this->error("IMAP Error: $error");
                }
            }

        } finally {
            imap_close($mailbox);
        }
    }
    
    /* ===================== HELPERS ===================== */

    private function connectImap(array $config, string $email)
    {
        $host = $config['imap_host'];
        $port = $config['imap_port'] ?? 993;
        $user = $config['imap_username'];
        
        try {
            $pass = decrypt($config['imap_password']);
        } catch (\Exception $e) {
            $pass = $config['imap_password']; // Fallback to plain text
        }

        $enc  = strtolower($config['imap_encryption'] ?? 'ssl');

        $flags = '/imap/' . ($enc === 'tls' ? 'tls' : 'ssl') . '/novalidate-cert';
        $mailbox = sprintf('{%s:%d%s}INBOX', $host, $port, $flags);

        $mbox = @imap_open($mailbox, $user, $pass);
        if (!$mbox) {
            $error = imap_last_error();
            $this->error("IMAP Connect Failed for $email: $error");
            Log::error('IMAP connect failed', [
                'email' => $email,
                'error' => $error
            ]);
        }
        return $mbox;
    }

    private function normalizeMessageId(?string $id): ?string
    {
        if (!$id) return null;
        return '<' . trim($id, '<> ') . '>';
    }

    private function decodeSubject(string $subject): string
    {
        $out = '';
        foreach (imap_mime_header_decode($subject) as $el) {
            $out .= $el->text;
        }
        return trim(preg_replace('/^\[.*?\]\s*/', '', $out));
    }

    private function isAddressedToUs($header, string $email): bool
    {
        $email = strtolower($email);
        [$local, $domain] = explode('@', $email);

        foreach (array_merge($header->to ?? [], $header->cc ?? []) as $addr) {
            $target = strtolower($addr->mailbox . '@' . $addr->host);

            if ($target === $email) return true;

            if (
                strpos($target, '+') !== false &&
                preg_replace('/\+.*/', '', $target) === "$local@$domain"
            ) {
                return true;
            }
        }
        return false;
    }

    private function findParent(?string $inReplyTo, ?string $references, $header)
    {
        if ($inReplyTo) {
            // 1. Exact Match (Wrapped: <id@domain>)
            if ($log = EmailLog::withTrashed()->where('message_id', $inReplyTo)->first()) {
                $this->info("  -> Match via In-Reply-To (Exact Wrapped): $inReplyTo");
                return $log;
            }
            
            $cleanInReplyTo = trim($inReplyTo, '<> ');
            
            // 2. Exact Match (Unwrapped: id@domain)
             if ($log = EmailLog::withTrashed()->where('message_id', $cleanInReplyTo)->first()) {
                $this->info("  -> Match via In-Reply-To (Exact Unwrapped): $cleanInReplyTo");
                return $log;
            }
            
            // 3. Fuzzy Match (Prefix: id / <id>)
            $idPart = explode('@', $cleanInReplyTo)[0];
            if ($idPart && $idPart !== $cleanInReplyTo) {
                 $fuzzyLog = EmailLog::withTrashed()->where(function($q) use ($idPart) {
                    $q->where('message_id', $idPart)
                      ->orWhere('message_id', '<' . $idPart . '>');
                 })->first();
                 if ($fuzzyLog) {
                     $this->info("  -> Match via In-Reply-To (Fuzzy Prefix): " . $idPart);
                     return $fuzzyLog;
                 }
            }
        }

        if ($references) {
            foreach (preg_split('/\s+/', $references) as $ref) {
                $ref = $this->normalizeMessageId($ref);
                
                // 1. Exact Match (Wrapped)
                if ($log = EmailLog::withTrashed()->where('message_id', $ref)->first()) {
                    $this->info("  -> Match via References (Exact Wrapped): $ref");
                    return $log; 
                }
                
                $cleanRef = trim($ref, '<> ');
                
                // 2. Exact Match (Unwrapped)
                if ($log = EmailLog::withTrashed()->where('message_id', $cleanRef)->first()) {
                    $this->info("  -> Match via References (Exact Unwrapped): $cleanRef");
                    return $log; 
                }
                
                // 3. Fuzzy Match (Prefix)
                $idPart = explode('@', $cleanRef)[0];
                 if ($idPart && $idPart !== $cleanRef) {
                     $fuzzyLog = EmailLog::withTrashed()->where(function($q) use ($idPart) {
                        $q->where('message_id', $idPart)
                          ->orWhere('message_id', '<' . $idPart . '>');
                     })->first();
                     if ($fuzzyLog) {
                         $this->info("  -> Match via References (Fuzzy Prefix): " . $idPart);
                         return $fuzzyLog;
                     }
                }
            }
        }

        // Gmail fallback
        if (isset($header->x_gm_thrid)) {
            $log = EmailLog::where('thread_id', $header->x_gm_thrid)->first();
            if ($log) {
                 $this->info("  -> Match via Gmail Thread ID");
                 return $log;
            }
        }
        
        // 4. Strict Subject Fallback
        if (!empty($header->subject)) {
            $subject = $this->decodeSubject($header->subject);
            $baseSubject = trim(preg_replace('/^((Re|Fwd|Aw|Antwort):\s*)+/i', '', $subject));
            
            // Extract sender email to ensure we match the correct contact's thread
            $fromEmail = null;
            if (isset($header->from[0])) {
                $fromEmail = strtolower($header->from[0]->mailbox . '@' . $header->from[0]->host);
            }

            if ($baseSubject && $fromEmail) {
                // Find LAST email with this subject sent TO this person
                $log = EmailLog::where(function($q) use ($baseSubject) {
                        $q->where('subject', $baseSubject)
                          ->orWhere('subject', 'Re: ' . $baseSubject)
                          ->orWhere('subject', 'LIKE', $baseSubject);
                    })
                    ->where('status', EmailLog::STATUS_SENT)
                    ->where('to_email', $fromEmail) // <--- CRITICAL FIX: Match the contact
                    ->orderBy('created_at', 'desc')
                    ->first();

                if ($log) {
                    $this->info("  -> Match via STRICT Subject Fallback: $baseSubject (ID: {$log->id})");
                    return $log;
                }
            }
        }

        return null;
    }

    private function getBody($mbox, int $uid): string
    {
        $structure = imap_fetchstructure($mbox, $uid, FT_UID);

        if (!isset($structure->parts)) {
            return $this->decodePart($mbox, $uid, 1, $structure);
        }

        foreach ($structure->parts as $i => $part) {
            if (strtoupper($part->subtype ?? '') === 'HTML') {
                return $this->decodePart($mbox, $uid, $i + 1, $part);
            }
        }

        foreach ($structure->parts as $i => $part) {
            if (strtoupper($part->subtype ?? '') === 'PLAIN') {
                return $this->decodePart($mbox, $uid, $i + 1, $part);
            }
        }

        return '';
    }

    private function decodePart($mbox, int $uid, int $partNo, $part): string
    {
        $data = imap_fetchbody($mbox, $uid, $partNo, FT_UID);

        if ($part->encoding == 3) {
            $data = base64_decode($data);
        } elseif ($part->encoding == 4) {
            $data = quoted_printable_decode($data);
        }

        return mb_convert_encoding($data, 'UTF-8', 'auto');
    }
}
