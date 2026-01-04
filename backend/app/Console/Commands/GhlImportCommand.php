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
        $tenantDb = 'archescrm_tenent_ghl';
        $this->info("Connecting to tenant database: {$tenantDb}");

        Config::set('database.connections.tenant.database', $tenantDb);
        DB::purge('tenant');
        DB::reconnect('tenant');

        $this->info("✅ Connected to tenant DB: {$tenantDb}");

        $files = [
         /*   '3D MODELING.csv',
            'Arches CRM.csv',
            'Arches ERP.csv',
            'Arches Property Management.csv',
            'Business Cold.csv',
            'CB Staff Augmentation.csv',
            'City Logan.csv',
            'Cold Calls.csv',
            'Hexagon Solutions.csv',
            'Hexagon_Export_Contacts_All_Jan_2026_9_29_AM.csv',
            'Instantly BIM and Revit campaigns.csv',
            'Leads from Pipedrive.csv',*/
           'Leads.csv',
           /* 'Opportunity Athletics.csv',
            'Sales Pipeline.csv',
            'Snitcher.csv',
            'Tyfoom.csv',*/
            'UK Leads.csv',
          /*  'Vinit.csv',
            'Website Lead.csv',*/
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
            while (($row = fgetcsv($handle)) !== false) {
               // sleep(2);
                // Map data using found indices
                 $name = $row[$idxName] ?? null;
                 $phone = $row[$idxPhone] ?? null;
                 $email = $row[$idxEmail] ?? null;

                 if (!$email) {
                     // Skip if no email
                     continue; 
                 }

                 // Split name based on user request: last space is the separator for last name
                 $name = trim($name);
                 $lastSpacePos = strrpos($name, ' ');

                 if ($lastSpacePos === false) {
                     $firstName = $name;
                     $lastName = '';
                 } else {
                     $firstName = substr($name, 0, $lastSpacePos);
                     $lastName = substr($name, $lastSpacePos + 1);
                 }

                 try {
                     // Check for duplicate email (including soft deleted)
                     $contact = \App\Models\Tenant\Contact::withTrashed()->where('email', $email)->first();

                     if ($contact) {
                         // Clean up related opportunities to prevent orphans (since we force delete contact)
                         $contact->opportunities()->forceDelete(); 
                         
                         $contact->forceDelete();
                         $this->info("Deleted existing contact: {$email}");
                     }

                     // Create new
                     $contact = \App\Models\Tenant\Contact::create([
                         'email' => $email,
                         'first_name' => $firstName,
                         'last_name' => $lastName,
                         'full_name' => $name,
                         'phone_no' => $phone,
                         'created_at' => now(),
                         'updated_at' => now(),
                     ]);
                     $this->info("Created contact: {$email}");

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
                             $contact->tags()->sync($tagIds);
                             $this->info("Attached " . count($tagIds) . " tags.");
                         }
                     }

                     // Handle Followers
                     $followersString = $row[$idxFollowers] ?? '';
                     if (!empty($followersString)) {
                         $followerNames = array_filter(array_map('trim', explode(',', $followersString)));
                         $followerIds = [];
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
                             $contact->followers()->sync($followerIds);
                             $this->info("Attached " . count($followerIds) . " followers.");
                         }
                     }

                     // Handle Pipeline & Stage
                     $pipelineName = $row[$headerMap['pipeline'] ?? $headerMap['pipeline name'] ?? -1] ?? null;
                     $stageName = $row[$headerMap['stage'] ?? $headerMap['stage name'] ?? -1] ?? null;
                     
                     // Helper to handle empty strings as null
                     $rawOppName = $row[$headerMap['opportunity name'] ?? $headerMap['opportunity'] ?? -1] ?? null;
                     $opportunityName = (!empty($rawOppName)) ? $rawOppName : ($name . ' Opportunity');

                     $statusName = $row[$headerMap['status'] ?? $headerMap['opportunity status'] ?? -1] ?? null;
                     $assignedName = $row[$headerMap['assigned'] ?? $headerMap['owner'] ?? -1] ?? null;

                     // Strict check: Only create if Pipeline AND Stage are present and not empty
                     if (!empty($pipelineName) && !empty($stageName)) {
                         $pipeline = \App\Models\Tenant\Pipline::firstOrCreate(['name' => $pipelineName]);
                         
                         $stage = \App\Models\Tenant\OpportunityStage::firstOrCreate([
                             'name' => $stageName,
                             'pipline_id' => $pipeline->id
                         ], [
                             'pipline_id' => $pipeline->id
                         ]);

                         // Resolve Status
                         $statusId = 1; // Default
                         if ($statusName) {
                             $opStatus = \App\Models\Tenant\OpportunityStatus::where('status', $statusName)
                                 ->first();
                             if ($opStatus) {
                                 $statusId = $opStatus->id;
                             }
                         }

                         // Resolve Owner (Assigned)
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

                         // Assign pipeline to contact
                         $contactData = ['pipline_id' => $pipeline->id];
                         if ($ownerId) {
                             $contactData['owner_id'] = $ownerId;
                             $contactData['agent_id'] = $ownerId; // Also set agent_id as fallback/alias if used
                         }
                         $contact->update($contactData);

                         // Create Opportunity
                         \App\Models\Tenant\Opportunity::create([
                             'contact_id' => $contact->id,
                             'opportunity_name' => $opportunityName, 
                             'pipline_id' => $pipeline->id,
                             'opportunity_stage_id' => $stage->id,
                             'opportunity_status_id' => $statusId,
                             'owner_id' => $ownerId, // Set owner
                             'status' => 'Open',
                             'created_at' => now(),
                             'updated_at' => now(),
                         ]);
                         $this->info("Created Opportunity '{$opportunityName}' for: {$email} with Status ID: {$statusId}" . ($ownerId ? " Assigned to: " . ($assignedName ?: "Company (Default)") : ""));
                     }
                 } catch (\Exception $e) {
                     $this->error("Error importing {$email}: " . $e->getMessage());
                 }
            }
            fclose($handle);
        }

        $this->info('GHL Import completed.');
    }
}
