<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

class GhlImportCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'ghl:import';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Import data from GoHighLevel';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting GHL Import...');

        // Connect to specific tenant database
       // $tenantDb = 'archescrm_tenent_ghl';
       $tenantDb = 'archesconscrm_tenant_topple';
        $this->info("Connecting to tenant database: {$tenantDb}");

        Config::set('database.connections.tenant.database', $tenantDb);
        DB::purge('tenant');
        DB::reconnect('tenant');

        $this->info("✅ Connected to tenant DB: {$tenantDb}");

        $this->importStages();
         /* 'Hexagon_Export_Contacts_All_Jan_2026_9_29_AM.csv',*/

        $files = [
            '3D MODELING.csv',
            'Arches CRM.csv',
            'Arches ERP.csv',
            'Arches Property Management.csv',
            'Business Cold.csv',
            'CB Staff Augmentation.csv',
            'City Logan.csv',
            'Cold Calls.csv',
            'Hexagon Solutions.csv',
            'Instantly BIM and Revit campaigns.csv',
            'Leads from Pipedrive.csv',
            'Leads.csv',
            'Opportunity Athletics.csv',
            'Sales Pipeline.csv',
            'Snitcher.csv',
            'Tyfoom.csv',
             'UK Leads.csv',
            'Vinit.csv',
            'Website Lead.csv'
        ];

        foreach ($files as $file) {
            $this->info("Processing file: {$file}");

            $filePath = public_path('ghl/' . $file);
            if (!file_exists($filePath)) {
                $this->error("File not found: {$filePath}");
                continue;
            }

            $handle = fopen($filePath, 'r');
            $header = fgetcsv($handle); // Read header
            
            // Normalize header for easier mapping (lowercase, trim)
            $normalizedHeader = array_map(function($h) {
                return strtolower(trim($h));
            }, $header);

            $headerMap = array_flip($normalizedHeader);
            
            // Expected columns (keys should be lowercase matches)
            // We want "contact name", "phone", "email"
            
            $idxName = $headerMap['contact name'] ?? $headerMap['name'] ?? null;
            $idxPhone = $headerMap['phone'] ?? $headerMap['phone number'] ?? null;
            $idxEmail = $headerMap['email'] ?? $headerMap['email address'] ?? null;
            $idxTags = $headerMap['tags'] ?? $headerMap['tag'] ?? null;
            $idxFollowers = $headerMap['followers'] ?? $headerMap['follower'] ?? null;
            $idxNotes = $headerMap['notes'] ?? $headerMap['note'] ?? null;
            $idxSource = $headerMap['source'] ?? null;
            $idxLeadValue = $headerMap['lead value'] ?? null;

            $missingCols = [];
            if ($idxName === null) $missingCols[] = 'Contact Name';
            if ($idxPhone === null) $missingCols[] = 'Phone';
            if ($idxEmail === null) $missingCols[] = 'Email';

            if (!empty($missingCols)) {
                 $errorMsg = "❌ File [{$file}] is missing columns: " . implode(', ', $missingCols) . ". Skipping.";
                 $this->error($errorMsg);
                 \Illuminate\Support\Facades\Log::error($errorMsg);
                 fclose($handle);
                 continue;
            }

            $rowLimit = 0; // limit for testing if needed
            $missingContactInfoCount = 0;
            $totalRows = 0;

            $duplicateCount = 0; // Initialize duplicate count

            while (($row = fgetcsv($handle)) !== false) {
                $totalRows++;
               // sleep(2);
                // Map data using found indices
                 $name = $row[$idxName] ?? null;
                 $phone = $row[$idxPhone] ?? null;
                 $email = $row[$idxEmail] ?? null;

                 // Skip if BOTH email and phone are missing
                 if (empty($email) && empty($phone)) {
                     $missingContactInfoCount++;
                     continue; 
                 }

                 // Split name based on user request: last space is the separator for last name
                 $name = $this->sanitizeUtf8(trim($name));
                 
                 $lastSpacePos = strrpos($name, ' ');

                 if ($lastSpacePos === false) {
                     $firstName = $name;
                     $lastName = '';
                 } else {
                     $firstName = substr($name, 0, $lastSpacePos);
                     $lastName = substr($name, $lastSpacePos + 1);
                 }

                 try {
                     // Check for duplicate (by email if present, or phone if present)
                     $contact = null;
                     
                     if (!empty($email)) {
                        $contact = \App\Models\Tenant\Contact::withTrashed()->where('email', $email)->first();
                     }
                     
                     if (!$contact && !empty($phone)) {
                        $contact = \App\Models\Tenant\Contact::withTrashed()->where('phone_no', $phone)->first();
                     }

                     // Handle Source
                     $sourceValue = $row[$idxSource] ?? null;
                     $sourceId = null;
                     if (!empty($sourceValue)) {
                         $sourceModel = \App\Models\Tenant\LeadSource::whereRaw('LOWER(name) = ?', [strtolower(trim($sourceValue))])->first();
                         if (!$sourceModel) {
                             $sourceModel = \App\Models\Tenant\LeadSource::create(['name' => trim($sourceValue)]);
                         }
                         $sourceId = $sourceModel->id;
                     }

                     $contactData = [
                         'first_name' => $firstName,
                         'last_name' => $lastName,
                         'full_name' => $name,
                         'email' => $email,
                         'phone_no' => $phone,
                         'source_id' => $sourceId,
                         'home_budget' => $row[$idxLeadValue] ?? null,
                         'updated_at' => now(),
                     ];

                     if ($contact) {
                         if ($contact->trashed()) {
                             $contact->restore();
                         }
                         $contact->update($contactData);
                         $duplicateCount++; // Count as "updated/duplicate handled"
                         $this->info("Updated existing contact: " . ($email ?: $phone));
                     } else {
                         // Create new
                         $contactData['created_at'] = now();
                         $contact = \App\Models\Tenant\Contact::create($contactData);
                         $this->info("Created contact: " . ($email ?: $phone));
                     }

                     // Handle Tags
                     $tagsString = $row[$idxTags] ?? '';
                     if (!empty($tagsString)) {
                         $tagNames = array_filter(array_map('trim', explode(',', $tagsString)));
                         $tagIds = [];
                         foreach ($tagNames as $tagName) {
                             // Skip URLs 
                             if (str_starts_with(strtolower($tagName), 'http')) {
                                 continue;
                             }

                             if (strlen($tagName) > 50) {
                                 $tagName = mb_substr($tagName, 0, 50);
                             }
                             
                             try {
                                 // Case-insensitive lookup
                                 $tag = \App\Models\Tenant\Tag::whereRaw('LOWER(name) = ?', [strtolower($tagName)])->first();
                                 if (!$tag) {
                                     $tag = \App\Models\Tenant\Tag::create(['name' => $tagName]);
                                 }
                                 $tagIds[] = $tag->id;
                             } catch (\Exception $e) {
                                 $this->warn("⚠️ Failed to process tag '{$tagName}': " . $e->getMessage());
                             }
                         }
                         if (!empty($tagIds)) {
                             // Use syncWithoutDetaching to merge tags instead of replacing
                             $contact->tags()->syncWithoutDetaching($tagIds);
                             $this->info("Attached " . count($tagIds) . " tags.");
                         }
                     }

                     // Handle Followers
                     $followerIds = [];
                     $followersString = $row[$idxFollowers] ?? '';
                     if (!empty($followersString)) {
                         $followerNames = array_filter(array_map('trim', explode(',', $followersString)));
                         
                         foreach ($followerNames as $identifier) {
                             $emp = \App\Models\Tenant\Employee::where('id', $identifier)
                                 ->orWhere('work_email', $identifier)
                                 ->orWhere('personal_email', $identifier)
                                 ->orWhereRaw("LOWER(CONCAT(first_name,' ',last_name)) = ?", [strtolower($identifier)])
                                 ->first();

                             if ($emp) {
                                 $followerIds[] = $emp->id;
                             } else {
                                 $this->warn("⚠️ Follower '{$identifier}' not found.");
                             }
                         }
                         if (!empty($followerIds)) {
                             // Sync without detaching
                             $contact->followers()->syncWithoutDetaching($followerIds);
                             $this->info("Attached " . count($followerIds) . " followers.");
                         }
                     }

                     // Resolve Owner (Assigned)
                     $assignedName = $row[$headerMap['assigned'] ?? $headerMap['owner'] ?? -1] ?? null;
                     $ownerId = 1; // Default to Company (ID 1) as requested
                     if ($assignedName) {
                         // Try to find employee by full name (first + last)
                         // Assuming assignedName is "John Doe"
                         $parts = explode(' ', trim($assignedName), 2);
                         $fName = $parts[0] ?? '';
                         $lName = $parts[1] ?? '';
                         
                         $employee = \App\Models\Tenant\Employee::where(function($q) use ($assignedName, $fName, $lName) {
                             $q->where(function($sub) use ($fName, $lName) {
                                 $sub->where('first_name', $fName)
                                     ->where('last_name', $lName);
                             })
                             ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$assignedName}%"]);
                         })->first();

                         if ($employee) {
                             $ownerId = $employee->id;
                         } else {
                             $this->warn("⚠️ Assigned user '{$assignedName}' not found. Defaulting to Company (ID 1).");
                         }
                     }

                     if ($ownerId) {
                         $contact->update([
                             'owner_id' => $ownerId,
                             'agent_id' => $ownerId
                         ]);
                     }

                     // Handle Pipeline & Stage
                     $pipelineName = $row[$headerMap['pipeline'] ?? $headerMap['pipeline name'] ?? -1] ?? null;
                     $stageName = $this->sanitizeUtf8($row[$headerMap['stage'] ?? $headerMap['stage name'] ?? -1] ?? null);

                     // Strict check: Only create if Pipeline AND Stage are present and not empty
                     if (!empty($pipelineName) && !empty($stageName)) {
                         $pipeline = \App\Models\Tenant\Pipline::firstOrCreate(['name' => $pipelineName]);
                         
                         $stage = \App\Models\Tenant\OpportunityStage::firstOrCreate([
                             'name' => $stageName,
                             'pipline_id' => $pipeline->id
                         ], [
                             'pipline_id' => $pipeline->id
                         ]);

                         // Helper to handle empty strings as null
                         $rawOppName = $row[$headerMap['opportunity name'] ?? $headerMap['opportunity'] ?? -1] ?? null;
                         $opportunityName = (!empty($rawOppName)) ? $rawOppName : 'hex_' . $name . ' Opportunity';

                         $statusName = $row[$headerMap['status'] ?? $headerMap['opportunity status'] ?? -1] ?? null;

                         // Resolve Status
                         $statusId = 1; // Default
                         if ($statusName) {
                             $opStatus = \App\Models\Tenant\OpportunityStatus::where('status', $statusName)
                                 ->first();
                             if ($opStatus) {
                                 $statusId = $opStatus->id;
                             }
                         }

                         // Assign pipeline to contact
                         $contactData = ['pipline_id' => $pipeline->id];
                         $contact->update($contactData);

                         // Create or Update Opportunity
                         // Uniqueness criteria: contact_id + opportunity_name (since pipeline/stage can change)
                         $opportunity = \App\Models\Tenant\Opportunity::updateOrCreate(
                             [
                                 'contact_id' => $contact->id,
                                 'opportunity_name' => $opportunityName,
                             ],
                             [
                                 'pipline_id' => $pipeline->id,
                                 'opportunity_stage_id' => $stage->id,
                                 'opportunity_status_id' => $statusId,
                                 'owner_id' => $ownerId, // Set owner
                                 'status' => 'Open',
                                 'updated_at' => now(),
                                 // 'created_at' is handled by Eloquent on create
                             ]
                         );
                         
                         $this->info(($opportunity->wasRecentlyCreated ? "Created" : "Updated") . " Opportunity '{$opportunityName}' for: " . ($email ?: $phone) . " with Status ID: {$statusId}" . ($ownerId ? " Assigned to: " . ($assignedName ?: "Company (Default)") : ""));

                         if (!empty($followerIds)) {
                             // Sync without detaching
                             $opportunity->followers()->syncWithoutDetaching($followerIds);
                             $this->info("Attached " . count($followerIds) . " followers to Opportunity.");
                         }
                     }

                     // Handle Notes
                     $noteContent = $row[$idxNotes] ?? null;
                     if (!empty($noteContent)) {
                        try {
                            // Prevent duplicate notes: check if note exists for this contact with same content
                            $note = \App\Models\Tenant\Note::where('contact_id', $contact->id)
                                ->where('note', $noteContent)
                                ->first();

                            if (!$note) {
                                \App\Models\Tenant\Note::create([
                                    'contact_id' => $contact->id,
                                    'opportunity_id' => isset($opportunity) ? $opportunity->id : null, 
                                    'note' => $noteContent,
                                    'agent_id' => $ownerId ?? null, // Assign to owner if exists
                                    'created_at' => now(),
                                    'updated_at' => now(),
                                ]);
                                $this->info("Added Note to contact: " . ($email ?: $phone));
                            }
                        } catch (\Exception $e) {
                             $this->warn("⚠️ Failed to add note for '" . ($email ?: $phone) . "': " . $e->getMessage());
                        }
                     }

                 } catch (\Exception $e) {
                     $this->error("Error importing " . ($email ?: $phone) . ": " . $e->getMessage());
                 }
            }
            
            $logMessage = "File: {$file} | Total Rows: {$totalRows} | Skipped (No Email/Phone): {$missingContactInfoCount} | Duplicates Replaced: {$duplicateCount}" . PHP_EOL;
            file_put_contents(public_path('ghl/ghl_import_summary.txt'), $logMessage, FILE_APPEND);

            $this->info("📊 Summary for {$file}:");
            $this->info("   Total Rows: {$totalRows}");
            $this->info("   Skipped (No Email/Phone): {$missingContactInfoCount}");
            $this->info("   Duplicates Replaced: {$duplicateCount}");

            if ($missingContactInfoCount > 0) {
                $this->error("⚠️ Skipped {$missingContactInfoCount} rows due to (both) missing email and phone in file: {$file}");
            }
            fclose($handle);
        }

        $this->info('GHL Import completed.');
    }

    private function importStages()
    {
        $this->info('Starting Stage Import...');
        $stagePath = public_path('ghl_stages');
        
        if (!is_dir($stagePath)) {
            $this->warn("Stage directory not found: {$stagePath}");
            return;
        }

        $files = glob($stagePath . '/*.csv');

        foreach ($files as $filePath) {
            $filename = basename($filePath, '.csv');
            // Decode filename in case of URL encoding (though basename usually handles it, good to be safe if manual naming involved)
            // But usually just using the name as is. 
            // The file "Arches CRM.csv" -> Pipeline Name: "Arches CRM"
            
            $pipelineName = $filename;
            $this->info("Processing Pipeline: {$pipelineName}");

            // Create/Find Pipeline
            $pipeline = \App\Models\Tenant\Pipline::firstOrCreate(['name' => $pipelineName]);

            if (($handle = fopen($filePath, 'r')) !== false) {
                $header = fgetcsv($handle); // Skip Header (Stage)
                
                while (($row = fgetcsv($handle)) !== false) {
                    $stageName = $this->sanitizeUtf8(trim($row[0] ?? ''));
                    if (empty($stageName)) continue;

                    // Create Stage
                    \App\Models\Tenant\OpportunityStage::firstOrCreate([
                        'name' => $stageName,
                        'pipline_id' => $pipeline->id
                    ], [
                        'pipline_id' => $pipeline->id
                    ]);
                }
                fclose($handle);
            }
        }
        $this->info('Stage Import Completed.');
    }

    private function sanitizeUtf8($string)
    {
        if (is_null($string) || $string === '') {
            return $string;
        }
        // Detect encoding or default to common ones if 'auto' is insufficient
        // 'auto' usually covers ASCII, UTF-8, etc. For Windows-1252, sometimes specific detection is needed.
        // We can force convert from common non-utf8 encodings if detection fails, 
        // but mb_convert_encoding with 'UTF-8', 'auto' is a good start.
        // Also checking for invalid utf8 sequences.
        
        if (!mb_check_encoding($string, 'UTF-8')) {
            return mb_convert_encoding($string, 'UTF-8', 'Windows-1252, ISO-8859-1, AUTO');
        }
        return $string;
    }
}
