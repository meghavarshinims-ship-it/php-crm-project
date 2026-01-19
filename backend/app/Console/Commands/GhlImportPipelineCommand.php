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

        $tenantDb = 'archescrm_tenent_skad';
        \Config::set('database.connections.tenant.database', $tenantDb);
        DB::purge('tenant');
        DB::reconnect('tenant');
        $this->info("✅ Connected to tenant DB: {$tenantDb}");

        // 1. Import Stages (Structure)
        $this->importStages(public_path('migration/hexagon_stages'), 'Hexagon');
        $this->importStages(public_path('migration/skad_stages'), 'Skad');

        // 2. Import Opportunities (Data)
       $this->importOpportunities(public_path('migration/hexagon_piplelines'), 'Hexagon');
       $this->importOpportunities(public_path('migration/skad_piplelines'), 'Skad');
        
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
                $idxValue = $headerMap['value'] ?? $headerMap['lead value'] ?? $headerMap['opportunity amount'] ?? null;
                // $idxSource = $headerMap['source'] ?? null; // Removed generic source

                // Extra Fields
                $idxCreated = $headerMap['created on'] ?? $headerMap['created'] ?? null;
                $idxUpdated = $headerMap['updated on'] ?? $headerMap['updated'] ?? null;
                $idxFollowers = $headerMap['followers'] ?? null;
                $idxNotes = $headerMap['notes'] ?? null;
                $idxTags = $headerMap['tags'] ?? null; 
                $idxOppId = $headerMap['opportunity id'] ?? null;
                
                // New Mapped Fields
                $idxBusinessName = $headerMap['business name'] ?? null;
                $idxOppSource = $headerMap['opportunity source'] ?? $headerMap['source'] ?? null; 
                $idxExpectedClose = $headerMap['expected closing date'] ?? null;
                $idxEstMoveIn = $headerMap['estimated move in date'] ?? $headerMap['estimated move in'] ?? null;
                $idxIndustryType = $headerMap['industry'] ?? $headerMap['industry type'] ?? null;
                $idxFollowUp = $headerMap['follow up'] ?? null;

                // Contact Fields from Opportunity CSV (Legacy/Mixed support)
                $idxDaysStage = $headerMap['days since last stage change date'] ?? null;
                $idxDaysStatus = $headerMap['days since last status change date'] ?? null;
                $idxDaysUpdated = $headerMap['days since last updated'] ?? null;

                while (($row = fgetcsv($handle)) !== false) {
                    // Identify Contact
                    $email = $row[$idxEmail] ?? null;
                    $phone = $row[$idxPhone] ?? null;
                    $contactName = $row[$idxContactName] ?? null;
                    $ghlContactId = isset($headerMap['contact id']) ? ($row[$headerMap['contact id']] ?? null) : null;
                    
                    $contact = null;
                    if ($ghlContactId) $contact = \App\Models\Tenant\Contact::where('upload_contact_id', $ghlContactId)->first();
                    if (!$contact && !empty($email)) $contact = \App\Models\Tenant\Contact::where('email', $email)->first();
                    if (!$contact && !empty($phone)) $contact = \App\Models\Tenant\Contact::where('phone_no', $phone)->first();
                    
                    if (!$contact) {
                        /// Skip if no contact found (or optionally create one?)
                        continue; 
                    }
                    
                    // Update Contact Custom Fields (Days Since...)
                    $contactUpdates = [];
                    // Removed direct industry update on contact based on new requirements to map to Opportunity, 
                    // BUT if the user wants it on Contact too, we can leave it. 
                    // User request specifically mapped "Industry" -> "industry_type_id" on OPPORTUNITY.
                    
                    $customUpdates = $contact->custom_fields ?? [];
                    $hasCustomChanges = false;
                    
                    if ($idxDaysStage !== null && isset($row[$idxDaysStage])) {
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
                        'hexagon' => 'Hexagon_',
                        'skad' => 'Skad_',
                        default => ''
                    };
                    
                    $oppNameRaw = $idxOppName !== null ? ($row[$idxOppName] ?? '') : '';
                    if (empty($oppNameRaw)) {
                         $oppName = $prefix . ($contactName ?: 'Unknown') . ' Opportunity';
                    } else {
                         // Check if already prefixed
                         if (!str_starts_with($oppNameRaw, $prefix)) {
                             $oppName = $prefix . $oppNameRaw;
                         } else {
                             $oppName = $oppNameRaw;
                         }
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
                    $createdAt = now();
                    if ($idxCreated !== null && !empty($row[$idxCreated])) {
                        try {
                            $createdAt = \Carbon\Carbon::parse($row[$idxCreated])->toDateTimeString();
                        } catch (\Exception $e) {
                             $this->warn("Failed to parse created_at: " . $row[$idxCreated]);
                        }
                    }

                    $updatedAt = now();
                    if ($idxUpdated !== null && !empty($row[$idxUpdated])) {
                        try {
                             $updatedAt = \Carbon\Carbon::parse($row[$idxUpdated])->toDateTimeString();
                        } catch (\Exception $e) {
                             $this->warn("Failed to parse updated_at: " . $row[$idxUpdated]);
                        }
                    }
                    
                    // -- New Fields Processing --
                    
                    // Lead Source
                    $oppSourceId = null;
                    if ($idxOppSource !== null && !empty($row[$idxOppSource])) {
                        $sourceName = $this->sanitizeUtf8(trim($row[$idxOppSource]));
                        if ($sourceName) {
                            $leadSource = \App\Models\Tenant\LeadSource::firstOrCreate(['name' => $sourceName]);
                            $oppSourceId = $leadSource->id;
                        }
                    }

                    // Industry Type
                    $industryTypeId = null;
                    if ($idxIndustryType !== null && !empty($row[$idxIndustryType])) {
                        $industryName = $this->sanitizeUtf8(trim($row[$idxIndustryType]));
                        if ($industryName) {
                            $indType = \App\Models\Tenant\IndustryType::firstOrCreate(['name' => $industryName]);
                            $industryTypeId = $indType->id;
                        }
                    }
                    
                    // Follow Up
                    $followUpId = null;
                    if ($idxFollowUp !== null && !empty($row[$idxFollowUp])) {
                         // Assuming FollowUp has a 'name' or 'title' or we just map text?
                         // User said "Follow Up -> follow_up_id". 
                         // If it's a generated ID, we might not map it directly unless we can find the referenced object.
                         // For now, if it's text, we might try to find a FollowUp Type/Status? 
                         // Check FollowUp model: `status`?
                         // If the CSV contains a specific Follow Up NAME/Title:
                         // $fup = \App\Models\Tenant\FollowUp::where('name', ...)->first();
                         // Just leaving null if no clear mapping logic exists for "Follow Up" string -> ID
                    }
                    
                    // Dates
                    $expectedCloseDate = null;
                    if($idxExpectedClose !== null && !empty($row[$idxExpectedClose])) {
                         try {
                              $expectedCloseDate = \Carbon\Carbon::parse($row[$idxExpectedClose])->format('Y-m-d');
                         } catch(\Exception $e) {}
                    }
                    
                    $estMoveInDate = null;
                    if ($idxEstMoveIn !== null && !empty($row[$idxEstMoveIn])) {
                         try {
                              $estMoveInDate = \Carbon\Carbon::parse($row[$idxEstMoveIn])->format('Y-m-d');
                         } catch (\Exception $e) {}
                    }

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
                            'opportunity_value' => $idxValue !== null ? ($row[$idxValue] ?? 0) : 0, // Mapped as requested
                            'owner_id' => 1, // Default owner
                            'status' => $statusName,
                            'business_name' => $idxBusinessName !== null ? $this->sanitizeUtf8($row[$idxBusinessName]) : null,
                            'opportunity_source' => $oppSourceId,
                            'industry_type_id' => $industryTypeId,
                            'expected_closing_date' => $expectedCloseDate,
                            'estimated_move_in' => $estMoveInDate,
                            'follow_up_id' => $followUpId,
                            'created_at' => $createdAt,
                            'updated_at' => $updatedAt,
                        ]
                    );

                    // Process Followers
                    if ($idxFollowers !== null && !empty($row[$idxFollowers])) {
                        $this->processFollowers($row[$idxFollowers], $opportunity);
                    }
                    
                    // Process Notes (Attach to Contact)
                    if ($idxNotes !== null && !empty($row[$idxNotes])) {
                         $this->processNotes($row[$idxNotes], $contact);
                    }
                    
                    // Process Tags (Available in Opportunity? Map to Opportunity tags)
                    if ($idxTags !== null && !empty($row[$idxTags])) {
                         $this->processTags($row[$idxTags], $opportunity); 
                    }
                }
                fclose($handle);
            }
        }
    }
    
    private function processTags($tagsString, $model) {
        if (!empty($tagsString)) {
             $tagNames = array_filter(array_map('trim', explode(',', $tagsString)));
             // Filter http/long tags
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
