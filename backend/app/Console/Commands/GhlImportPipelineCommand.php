<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class GhlImportPipelineCommand extends Command
{
    protected $signature = 'ghl:import-pipeline';
    protected $description = 'Import Pipelines and Stages from GoHighLevel Export';

    public function handle()
    {
        $this->info('Starting GHL Pipeline Import...');

        $tenantDb = 'archesconscrm_tenant_data_migration';
        \Config::set('database.connections.tenant.database', $tenantDb);
        DB::purge('tenant');
        DB::reconnect('tenant');
        $this->info("✅ Connected to tenant DB: {$tenantDb}");

        // 1. Import Stages (Structure)
        $this->importStages(public_path('migration/hexagon_stages'), 'Hexagon');
        $this->importStages(public_path('migration/skad_stages'), 'Skad');

        // 2. Import Opportunities (Data)
      //  $this->importOpportunities(public_path('migration/hexagon_piplelines'), 'Hexagon');
    //    $this->importOpportunities(public_path('migration/skad_piplelines'), 'Skad');
        
        $this->info('GHL Pipeline Import completed.');
    }

    private function importStages($path, $sourceLabel)
    {
        $this->info("Starting Stage Import for {$sourceLabel}...");
        
        if (!is_dir($path)) {
            $this->warn("Directory not found: {$path}");
            return;
        }

        $files = glob($path . '/*.csv');

        foreach ($files as $filePath) {
            $pipelineName = basename($filePath, '.csv');
            $pipeline = \App\Models\Tenant\Pipline::firstOrCreate(['name' => $pipelineName]);

            if (($handle = fopen($filePath, 'r')) !== false) {
                // Skip header "Stage"
                fgetcsv($handle); 
                
                while (($row = fgetcsv($handle)) !== false) {
                    $stageName = $this->sanitizeUtf8(trim($row[0] ?? ''));
                    if (empty($stageName)) continue;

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
    }

    private function importOpportunities($path, $sourceLabel)
    {
        $this->info("Starting Opportunity Import for {$sourceLabel}...");
        
        if (!is_dir($path)) {
            $this->warn("Directory not found: {$path}");
            return;
        }

        $files = glob($path . '/*.csv');
        
        foreach ($files as $filePath) {
            $pipelineName = basename($filePath, '.csv');
            $this->info("Processing Opportunities for Pipeline: {$pipelineName}");
            
            // Determine Pipeline ID
            $pipeline = \App\Models\Tenant\Pipline::firstOrCreate(['name' => $pipelineName]);

            if (($handle = fopen($filePath, 'r')) !== false) {
                $header = fgetcsv($handle);
                $normalizedHeader = array_map(function($h) { return strtolower(trim($h)); }, $header);
                $headerMap = array_flip($normalizedHeader);
                
                $idxOppName = $headerMap['opportunity name'] ?? null;
                $idxContactName = $headerMap['contact name'] ?? null;
                $idxEmail = $headerMap['email'] ?? null;
                $idxPhone = $headerMap['phone'] ?? null;
                $idxStage = $headerMap['stage'] ?? null;
                $idxStatus = $headerMap['status'] ?? null;
                $idxOwner = $headerMap['owner'] ?? $headerMap['assigned'] ?? null;
                $idxValue = $headerMap['value'] ?? $headerMap['lead value'] ?? null;
                $idxSource = $headerMap['source'] ?? null;
                
                // Extra Fields
                // Extra Fields
                $idxCreated = $headerMap['created on'] ?? $headerMap['created'] ?? null;
                $idxUpdated = $headerMap['updated on'] ?? $headerMap['updated'] ?? null;
                $idxFollowers = $headerMap['followers'] ?? null;
                $idxNotes = $headerMap['notes'] ?? null;
                $idxTags = $headerMap['tags'] ?? null; 
                $idxOppId = $headerMap['opportunity id'] ?? null;
                
                // Contact Fields from Opportunity CSV
                $idxIndustry = $headerMap['industry'] ?? null;
                $idxSource = $headerMap['source'] ?? null;
                $idxDaysStage = $headerMap['days since last stage change date'] ?? null;
                $idxDaysStatus = $headerMap['days since last status change date'] ?? null;
                $idxDaysUpdated = $headerMap['days since last updated'] ?? null;

                while (($row = fgetcsv($handle)) !== false) {
                    // Identify Contact (Unchanged logic)
                    $email = $row[$idxEmail] ?? null;
                    $phone = $row[$idxPhone] ?? null;
                    $contactName = $row[$idxContactName] ?? null;
                    $ghlContactId = $headerMap['contact id'] ? ($row[$headerMap['contact id']] ?? null) : null;
                    
                    $contact = null;
                    if ($ghlContactId) $contact = \App\Models\Tenant\Contact::where('upload_contact_id', $ghlContactId)->first();
                    if (!$contact && !empty($email)) $contact = \App\Models\Tenant\Contact::where('email', $email)->first();
                    if (!$contact && !empty($phone)) $contact = \App\Models\Tenant\Contact::where('phone_no', $phone)->first();
                    
                    if (!$contact) {
                         continue; 
                    }
                    
                    // Update Contact Fields (Industry, Source, Custom Fields)
                    $contactUpdates = [];
                    if ($idxIndustry !== null && !empty($row[$idxIndustry])) {
                        $contactUpdates['industry'] = $this->sanitizeUtf8($row[$idxIndustry]);
                    }
                    if ($idxSource !== null && !empty($row[$idxSource])) {
                        $contactUpdates['source'] = $this->sanitizeUtf8($row[$idxSource]);
                    }
                    
                    // Custom Fields for Days Since...
                    $customUpdates = $contact->custom_fields ?? [];
                    $hasCustomChanges = false;
                    
                    if ($idxDaysStage !== null && isset($row[$idxDaysStage])) { // Allow 0
                        $customUpdates['days_since_last_stage_change'] = $row[$idxDaysStage];
                        $hasCustomChanges = true;
                    }
                    if ($idxDaysStatus !== null && isset($row[$idxDaysStatus])) {
                        $customUpdates['days_since_last_status_change'] = $row[$idxDaysStatus];
                        $hasCustomChanges = true;
                    }
                    if ($idxDaysUpdated !== null && isset($row[$idxDaysUpdated])) {
                        $customUpdates['days_since_last_updated'] = $row[$idxDaysUpdated];
                        $hasCustomChanges = true;
                    }
                    
                    if ($hasCustomChanges) {
                        $contactUpdates['custom_fields'] = $customUpdates;
                    }
                    
                    if (!empty($contactUpdates)) {
                        $contact->update($contactUpdates);
                    }

                    // Opportunity Name
                    $prefix = match(strtolower($sourceLabel)) {
                        'hexagon' => 'hex_',
                        'skad' => 'skad_',
                        default => ''
                    };
                    
                    $oppNameRaw = $idxOppName !== null ? ($row[$idxOppName] ?? '') : '';
                    if (empty($oppNameRaw)) {
                         $oppName = $prefix . ($contactName ?: 'Unknown') . ' Opportunity';
                    } else {
                         $oppName = $prefix . $oppNameRaw;
                    }
                    
                    // Stage
                    $stageName = $idxStage !== null ? $this->sanitizeUtf8($row[$idxStage] ?? '') : '';
                    $stage = null;
                    if (!empty($stageName)) {
                        $stage = \App\Models\Tenant\OpportunityStage::where('pipline_id', $pipeline->id)
                                    ->where('name', $stageName)->first();
                        if (!$stage) {
                             $stage = \App\Models\Tenant\OpportunityStage::create(['name' => $stageName, 'pipline_id' => $pipeline->id]);
                        }
                    }

                    // Status
                    $statusName = $idxStatus !== null ? ($row[$idxStatus] ?? 'Open') : 'Open';
                    $statusId = 1; 
                    if ($statusName) {
                        $opStatus = \App\Models\Tenant\OpportunityStatus::where('status', $statusName)->first();
                        if ($opStatus) $statusId = $opStatus->id;
                    }

                    // Timestamps
                    $createdAt = ($idxCreated !== null && !empty($row[$idxCreated])) ? date('Y-m-d H:i:s', strtotime($row[$idxCreated])) : now();
                    $updatedAt = ($idxUpdated !== null && !empty($row[$idxUpdated])) ? date('Y-m-d H:i:s', strtotime($row[$idxUpdated])) : now();
                    
                    // Opportunity Creation
                    $opportunity = \App\Models\Tenant\Opportunity::updateOrCreate(
                        [
                            'contact_id' => $contact->id,
                            'pipline_id' => $pipeline->id,
                            'opportunity_name' => $oppName 
                        ],
                        [
                            'opportunity_stage_id' => $stage ? $stage->id : null,
                            'opportunity_status_id' => $statusId,
                            'amount' => $idxValue !== null ? ($row[$idxValue] ?? 0) : 0,
                            'owner_id' => 1, // Default owner
                            'status' => $statusName,
                            'created_at' => $createdAt,
                            'updated_at' => $updatedAt,
                        ]
                    );

                    // Process Followers
                    if ($idxFollowers !== null && !empty($row[$idxFollowers])) {
                        // Assuming helper `processFollowers` is available or duplicated.
                        // I need to duplicate `processFollowers` logic here since it's private in Contacts command.
                        $this->processFollowers($row[$idxFollowers], $opportunity);
                    }
                    
                    // Process Notes (Attach to Contact usually)
                    if ($idxNotes !== null && !empty($row[$idxNotes])) {
                         $this->processNotes($row[$idxNotes], $contact);
                    }
                    
                    // Process Tags (Opportunity or Contact? Usually Contact, but GHL might have Opp tags)
                    if ($idxTags !== null && !empty($row[$idxTags])) {
                        // $this->processTags($row[$idxTags], $contact); // Optional
                    }
                }
                fclose($handle);
            }
        }
    }

    private function processFollowers($followersString, $model) {
        if (!empty($followersString)) {
             $followerNames = array_filter(array_map('trim', explode(',', $followersString)));
             $followerIds = [];
             foreach ($followerNames as $identifier) {
                 $emp = \App\Models\Tenant\Employee::where('id', $identifier)
                     ->orWhere('work_email', $identifier)
                     ->orWhere('personal_email', $identifier)
                     ->orWhereRaw("LOWER(CONCAT(first_name,' ',last_name)) = ?", [strtolower($identifier)])->first();
                 if ($emp) $followerIds[] = $emp->id;
             }
             if (!empty($followerIds) && method_exists($model, 'followers')) $model->followers()->syncWithoutDetaching($followerIds);
        }
    }

    private function processNotes($noteContent, $contact) {
        if (!empty($noteContent)) {
            $note = \App\Models\Tenant\Note::where('contact_id', $contact->id)->where('note', $noteContent)->first();
            if (!$note) {
                 \App\Models\Tenant\Note::create([
                    'contact_id' => $contact->id,
                    'note' => $noteContent,
                    'agent_id' => 1, // Default owner
                    'created_at' => now(), 'updated_at' => now()
                 ]);
            }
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
