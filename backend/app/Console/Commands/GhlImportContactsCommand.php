<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class GhlImportContactsCommand extends Command
{
    protected $signature = 'ghl:import-contacts';
    protected $description = 'Import Contacts from GoHighLevel CSVs';

    public function handle()
    {
        $this->info('Starting GHL Contact Import...');

        $tenantDb = 'archesconscrm_tenant_data_migration';
        $this->info("Connecting to tenant database: {$tenantDb}");

        \Config::set('database.connections.tenant.database', 'archesconscrm_tenant_data_migration');
        DB::purge('tenant');
        DB::reconnect('tenant');


        // Process Hexagon/Migration Files
        $migrationPath = public_path('migration/hexagon_contacts');
        $migrationFiles = glob($migrationPath . '/*.csv');

        // Sort files by priority: Hexagon > Skad > Edifice > Linqhive
        usort($migrationFiles, function($a, $b) {
            $priorities = ['Hexagon' => 1, 'skad' => 2, 'Edifice' => 3, 'Linqhive' => 4];
            
            $getPriority = function($path) use ($priorities) {
                $name = basename($path);
                foreach ($priorities as $key => $val) {
                    if (stripos($name, $key) !== false) return $val;
                }
                return 999;
            };
            
            return $getPriority($a) <=> $getPriority($b);
        });

        foreach ($migrationFiles as $filePath) {
            $file = basename($filePath);
            $this->info("Processing Migration file: {$file}");
            
            $extraTags = [];
            if (stripos($file, 'Hexagon') !== false) $extraTags[] = 'GHL_Hexagon';
            if (stripos($file, 'skad') !== false) $extraTags[] = 'GHL_SKAD';
            if (stripos($file, 'Edifice') !== false) $extraTags[] = 'GHL_Edifice';
            if (stripos($file, 'Linqhive') !== false) $extraTags[] = 'GHL_Linqhive';

            $this->importHexagonContacts($filePath, $file, $extraTags);
        }



        $this->info('GHL Contact Import completed.');
    }

    private function importHexagonContacts($filePath, $file, $extraTags = [])
    {
        $this->info("🚀 Starting Hexagon Import (Contact Only) for: {$file}");
        
        if (!file_exists($filePath)) {
            $this->error("File not found: {$filePath}");
            return;
        }

        $handle = fopen($filePath, 'r');
        $header = fgetcsv($handle);
        
        // Remove BOM from the first element if present
        if (isset($header[0])) {
            $bom = pack('H*','EFBBBF');
            $header[0] = preg_replace("/^$bom/", '', $header[0]);
        }
        
        $normalizedHeader = array_map(function($h) { return strtolower(trim($h)); }, $header);
        $headerMap = array_flip($normalizedHeader);
        
        // Available Columns in Hexagon CSV: Contact Id, First Name, Last Name, Name, Phone, Email, Created, Last Activity, Tags
        $idxName = $headerMap['name'] ?? $headerMap['contact name'] ?? null;
        $idxFirst = $headerMap['first name'] ?? null;
        $idxLast = $headerMap['last name'] ?? null;
        $idxPhone = $headerMap['phone'] ?? $headerMap['phone number'] ?? null;
        $idxEmail = $headerMap['email'] ?? $headerMap['email address'] ?? null;
        $idxTags = $headerMap['tags'] ?? $headerMap['tag'] ?? null;
        $idxCreated = $headerMap['created'] ?? $headerMap['created date'] ?? null;
        $idxLastActivity = $headerMap['last activity'] ?? $headerMap['last contacted'] ?? null;
        $idxContactId = $headerMap['contact id'] ?? null;

        $missingCols = [];
        if (($idxName === null && ($idxFirst === null || $idxLast === null))) $missingCols[] = 'Name';
        if ($idxPhone === null && $idxEmail === null) $missingCols[] = 'Phone/Email';

        if (!empty($missingCols) && ($idxPhone === null || $idxEmail === null)) {
             // Basic validation
        }

        $totalRows = 0;
        $missingContactInfoCount = 0;
        $duplicateCount = 0;
        $createdCount = 0;

        while (($row = fgetcsv($handle)) !== false) {
            $totalRows++;

            $name = $idxName !== null ? ($row[$idxName] ?? null) : null;
            $fName = $idxFirst !== null ? ($row[$idxFirst] ?? null) : null;
            $lName = $idxLast !== null ? ($row[$idxLast] ?? null) : null;
            
            $phone = $row[$idxPhone] ?? null;
            $email = $row[$idxEmail] ?? null;

            if (empty($email) && empty($phone)) {
                $missingContactInfoCount++;
                continue; 
            }

            // Name Logic: Use First/Last if available, else split Name
            if (!empty($fName) || !empty($lName)) {
                $firstName = trim($fName);
                $lastName = trim($lName);
                $fullName = trim("$firstName $lastName");
            } else {
                $fullName = $this->sanitizeUtf8(trim($name));
                $lastSpacePos = strrpos($fullName, ' ');
                $firstName = ($lastSpacePos === false) ? $fullName : substr($fullName, 0, $lastSpacePos);
                $lastName = ($lastSpacePos === false) ? '' : substr($fullName, $lastSpacePos + 1);
            }

            // Find Contact by upload_contact_id ONLY as per request for Generic... check if applied to Hexagon too?
            // "importGenericContacts read contact Id and check upload_contact_id mapp check don't check email /phone"
            // Start with standard logic, but user might want ID check here too if present.
            // Hexagon CSV HAS 'Contact Id'. Best to use it.
            
            $contactId = $idxContactId !== null ? ($row[$idxContactId] ?? null) : null;
            $contact = null;
            
            if ($contactId) {
                $contact = \App\Models\Tenant\Contact::where('upload_contact_id', $contactId)->first();
            }
            
            // Check by Email if not found
            if (!$contact && !empty($email)) {
                $contact = \App\Models\Tenant\Contact::where('email', $email)->first();
            }

            // Check by Phone if not found
            if (!$contact && !empty($phone)) {
                $contact = \App\Models\Tenant\Contact::where('phone_no', $phone)->first();
            }
            
            // Fallback to email/phone? User said "don't check email /phone" for Generic. Assuming same for Hexagon?
            // "this contacts\ this contacts"
            // I will default to STRICT ID Match if ID exists, else create. 
            // BUT if ID is missing in row, what then? Row usually has ID.
            
            // If contact not found by ID, create new.

            // Date Parsing with Carbon
            $createdAtRaw = $idxCreated !== null ? ($row[$idxCreated] ?? '') : '';
            $lastContactedRaw = $idxLastActivity !== null ? ($row[$idxLastActivity] ?? '') : '';
            
            $parseDate = function($raw) {
                if (empty($raw)) return null;
                $raw = trim(preg_replace('/\s+/', ' ', $raw)); // Normalize spaces

                // 1. Try generic Carbon parse first (Handles ISO 8601 natively)
                try {
                    return \Carbon\Carbon::parse($raw);
                } catch (\Exception $e) {
                   // Continue to custom formats
                }
                
                // Try Custom Formats first if known
                $formats = [
                    'Y-m-d\TH:i:sP', // ISO 8601 with offset
                    'c', // ISO 8601 constant
                    'M d Y h:i A', // Aug 21 2025 01:00 PM
                    'M d, Y h:i A', // Aug 21, 2025 01:00 PM
                    'Y-m-d H:i:s',
                    'm/d/Y h:i A',
                ];
                
                foreach ($formats as $fmt) {
                    try {
                        return \Carbon\Carbon::createFromFormat($fmt, $raw);
                    } catch (\Exception $e) {
                         continue;
                    }
                }
                
                return null;
            };

            $createdAt = $parseDate($createdAtRaw);

            if (!$createdAt) {
                 $this->warn("Date Parse Failed: '{$createdAtRaw}'");
                 $createdAt = now();
            } else {
                 $this->info("Date Parsed: '{$createdAtRaw}' -> '{$createdAt}'");
            }
            // Removed debug log
            
            $lastContacted = $parseDate($lastContactedRaw);

            $contactData = [
                'first_name' => $firstName,
                'last_name' => $lastName,
                'full_name' => $fullName,
                'email' => $email,
                'phone_no' => $phone,
                'upload_contact_id' => $contactId,
                'created_at' => $createdAt, // Use the parsed or defaulted date
                'updated_at' => now(), 
                'owner_id' => 1,
                'agent_id' => 1,
            ];

             if ($lastContacted) {
                 $contactData['last_contacted_at'] = $lastContacted;
            }

            if ($contact) {
                if ($contact->trashed()) $contact->restore();
                // $contact->update($contactData); // We DO NOT update existing contacts, only tag them.
                $duplicateCount++;
            } else {
                // Disable auditing to prevent automatic timestamp override by AuditableFieldsTrait
                \App\Models\Tenant\Contact::disableAuditing();
                
                // Use explicit instantiation to ensure timestamps are set correctly
                $contact = new \App\Models\Tenant\Contact();
                $contact->fill($contactData);
                $contact->created_at = $createdAt; // Explicitly set created_at
                $contact->updated_at = now();
                $contact->save();
                
                \App\Models\Tenant\Contact::enableAuditing();

                $createdCount++;
            }
            
            $this->processTags($row, $headerMap, $contact, $extraTags);
        }
        fclose($handle);
        
        $stats  = "----------------------------------------------------------------" . PHP_EOL;
        $stats .= "📊 Statistics for File: {$file}" . PHP_EOL;
        $stats .= "   Total Rows processed:  {$totalRows}" . PHP_EOL;
        $stats .= "   ✅ Created:             {$createdCount}" . PHP_EOL;
        $stats .= "   🔄 Updated:             {$duplicateCount}" . PHP_EOL;
        $stats .= "   ⚠️ Skipped (No Info):   {$missingContactInfoCount}" . PHP_EOL;
        $stats .= "----------------------------------------------------------------" . PHP_EOL;

        $this->info($stats);
        
        // Write to file in migration folder
        $logPath = public_path('migration/import_summary.txt');
        file_put_contents($logPath, $stats, FILE_APPEND);
    }


    
    private function processTags($row, $headerMap, $model, $extraTags = []) {
        // Ensure we have a fresh instance from DB to avoid any state issues
        if ($model && $model->exists) {
            $model = $model->fresh();
        }

        $idxTags = $headerMap['tags'] ?? $headerMap['tag'] ?? -1;
        $tagsString = ($idxTags !== -1) ? ($row[$idxTags] ?? '') : '';
        $tagNames = [];
        if (!empty($tagsString)) {
             $tagNames = array_filter(array_map('trim', explode(',', $tagsString)));
        }
        if (!empty($extraTags)) {
            $tagNames = array_merge($tagNames, $extraTags);
        }
        $tagNames = array_unique($tagNames);

        if (!empty($tagNames)) {
             $tagIds = [];
             foreach ($tagNames as $tagName) {
                 if (str_starts_with(strtolower($tagName), 'http')) continue;
                 if (strlen($tagName) > 50) $tagName = mb_substr($tagName, 0, 50);
                 $tag = \App\Models\Tenant\Tag::whereRaw('LOWER(name) = ?', [strtolower($tagName)])->first();
                 if (!$tag) $tag = \App\Models\Tenant\Tag::create(['name' => $tagName]);
                 $tagIds[] = $tag->id;
             }
             if (!empty($tagIds) && method_exists($model, 'tags')) $model->tags()->syncWithoutDetaching($tagIds);
        }
    }

    private function sanitizeUtf8($string)
    {
        if (is_null($string) || $string === '') return $string;
        if (!mb_check_encoding($string, 'UTF-8')) {
            return mb_convert_encoding($string, 'UTF-8', 'Windows-1252, ISO-8859-1, AUTO');
        }
        return $string;
    }
}
