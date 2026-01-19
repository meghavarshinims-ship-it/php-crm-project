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
         $this->importStages(public_path('migration/skad_stages'), 'SKAD');

        // 2. Import Opportunities (Data)
       $this->importOpportunities(public_path('migration/hexagon_piplelines'), 'Hexagon');
       $this->importOpportunities(public_path('migration/skad_piplelines'), 'SKAD');
        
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
            $pipelineNameRaw = basename($filePath, '.csv');
            $prefix = match(strtolower($sourceLabel)) {
                'hexagon' => 'Hexagon_',
                'skad' => 'Skad_',
                default => ''
            };
            
            $targetName = str_starts_with($pipelineNameRaw, $prefix) ? $pipelineNameRaw : $prefix . $pipelineNameRaw;
            
            // 1. Check for Target Name
            $pipeline = \App\Models\Tenant\Pipline::where('name', $targetName)->first();
            
            if (!$pipeline) {
                // 2. Check for Raw Name
                $pipeline = \App\Models\Tenant\Pipline::where('name', $pipelineNameRaw)->first();
                
                if ($pipeline) {
                    // Rename existing
                    $pipeline->update(['name' => $targetName]);
                    $this->info("Renamed Pipeline '{$pipelineNameRaw}' to '{$targetName}'");
                } else {
                    // 3. Create New
                    $pipeline = \App\Models\Tenant\Pipline::create(['name' => $targetName]);
                }
            }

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

        $stats = [
            'total' => 0,
            'created' => 0,
            'updated' => 0,
            'stages_not_matched' => [],
            'statuses_not_matched' => [],
            'followers_not_matched' => [],
            'follow_ups_not_matched' => [],
            'owners_not_matched' => [],
            'notes_started' => 0,
            'notes_added' => 0,
            'errors' => [],
        ];

        $files = glob($path . '/*.csv');
        
        foreach ($files as $filePath) {
            // Determine Pipeline ID
            $pipelineNameRaw = basename($filePath, '.csv');
             $prefix = match(strtolower($sourceLabel)) {
                'hexagon' => 'Hexagon_',
                'skad' => 'Skad_',
                default => ''
            };
            
            $targetName = str_starts_with($pipelineNameRaw, $prefix) ? $pipelineNameRaw : $prefix . $pipelineNameRaw;

            // 1. Check for Target Name
            $pipeline = \App\Models\Tenant\Pipline::where('name', $targetName)->first();
            
            if (!$pipeline) {
                // 2. Check for Raw Name
                $pipeline = \App\Models\Tenant\Pipline::where('name', $pipelineNameRaw)->first();
                
                if ($pipeline) {
                     // Rename existing
                     $pipeline->update(['name' => $targetName]);
                     $this->info("Renamed Pipeline '{$pipelineNameRaw}' to '{$targetName}'");
                } else {
                     // 3. Create New
                     $pipeline = \App\Models\Tenant\Pipline::create(['name' => $targetName]);
                }
            }

            if (($handle = fopen($filePath, 'r')) !== false) {
                // Get header, trim elements, and lowercase them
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

                $rowNumber = 1;
                while (($row = fgetcsv($handle)) !== false) {
                    $rowNumber++;
                    try {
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


                    // Opportunity Name
                    $oppName = $idxOppName !== null ? ($row[$idxOppName] ?? '') : '';
                    if (empty($oppName)) {
                         $oppName = ($contactName ?: 'Unknown') . ' Opportunity';
                    }
                    
                    $stats['total']++;

                    // Stage
                    $stageName = $idxStage !== null ? $this->sanitizeUtf8($row[$idxStage] ?? '') : '';
                    $stage = null;
                    if (!empty($stageName)) {
                        $stage = \App\Models\Tenant\OpportunityStage::where('pipline_id', $pipeline->id)
                                    ->where('name', $stageName)->first();
                        if (!$stage) {
                             // Track not matched before creating
                             $stats['stages_not_matched'][] = $stageName;
                             $stage = \App\Models\Tenant\OpportunityStage::create(['name' => $stageName, 'pipline_id' => $pipeline->id]);
                        }
                    }

                    // Status
                    $statusName = $idxStatus !== null ? ($row[$idxStatus] ?? 'Open') : 'Open';
                    $statusId = 1; 
                    if ($statusName) {
                        $opStatus = \App\Models\Tenant\OpportunityStatus::where('status', $statusName)->first();
                        if ($opStatus) {
                            $statusId = $opStatus->id;
                        } else {
                            $stats['statuses_not_matched'][] = $statusName;
                        }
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
                         $fupName = trim($row[$idxFollowUp]);
                         $fup = \App\Models\Tenant\FollowUp::where('name', $fupName)->first();
                         if ($fup) {
                             $followUpId = $fup->id;
                         } else {
                             $stats['follow_ups_not_matched'][] = $fupName;
                         }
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
                    
                    // Calculated Timestamps (from Days Since)
                    $lastStageChangedAt = null;
                    if ($idxDaysStage !== null && isset($row[$idxDaysStage])) {
                        $daysStr = str_ireplace([' days', ' day'], '', trim($row[$idxDaysStage]));
                        if (is_numeric($daysStr)) {
                             $lastStageChangedAt = now()->subDays((int)$daysStr)->toDateTimeString();
                        }
                    }

                    $lastStatusChangedAt = null;
                    if ($idxDaysStatus !== null && isset($row[$idxDaysStatus])) {
                        $daysStr = str_ireplace([' days', ' day'], '', trim($row[$idxDaysStatus]));
                         if (is_numeric($daysStr)) {
                             $lastStatusChangedAt = now()->subDays((int)$daysStr)->toDateTimeString();
                        }
                    }

                    // Opportunity Creation / Update Logic
                    // User requested to remove GHL ID logic and allow duplicates.
                    // This means we DO NOT lookup by ID or Name. We strictly CREATE new records.
                    
                    $ghlOppId = $idxOppId !== null ? ($row[$idxOppId] ?? null) : null;
                    $opportunity = null;

                    // 1. Try finding by GHL ID first (Priority)
                    if ($ghlOppId) {
                        $opportunity = \App\Models\Tenant\Opportunity::whereJsonContains('custom_fields->ghl_opportunity_id', $ghlOppId)->first();
                    }

                    // 2. If not found, create new (allows duplicates)
                    // We DO NOT look up by name anymore to allow duplicate names.
                    
                    // Owner Lookup
                    $ownerId = 1; // Default
                    if ($idxOwner !== null && !empty($row[$idxOwner])) {
                        $ownerIdentifier = trim($row[$idxOwner]);
                        
                        // Apply specific name fix if needed
                        if (strtolower($ownerIdentifier) === 'j daks') {
                             $ownerIdentifier = 'Daks J';
                        }

                        $emp = \App\Models\Tenant\Employee::where('id', $ownerIdentifier)
                             ->orWhere('work_email', $ownerIdentifier)
                             ->orWhere('personal_email', $ownerIdentifier)
                             ->orWhereRaw("LOWER(CONCAT(first_name,' ',last_name)) = ?", [strtolower($ownerIdentifier)])->first();
                        
                        if ($emp) {
                            $ownerId = $emp->id;
                        } else {
                            if (!in_array($ownerIdentifier, $stats['owners_not_matched'])) {
                                $stats['owners_not_matched'][] = $ownerIdentifier;
                            }
                        }
                    }

                    $oppData = [
                        'contact_id' => $contact->id,
                        'pipline_id' => $pipeline->id,
                        'opportunity_name' => $oppName,
                        'opportunity_stage_id' => $stage ? $stage->id : null,
                        'opportunity_status_id' => $statusId,
                        'opportunity_value' => $idxValue !== null ? ($row[$idxValue] ?? 0) : 0, // Mapped as requested
                        'owner_id' => $ownerId,
                        'status' => $statusName,
                        'business_name' => $idxBusinessName !== null ? $this->sanitizeUtf8($row[$idxBusinessName]) : null,
                        'opportunity_source' => $oppSourceId,
                        'industry_type_id' => $industryTypeId,
                        'expected_closing_date' => $expectedCloseDate,
                        'estimated_move_in' => $estMoveInDate,
                        'follow_up_id' => $followUpId,
                        'updated_at' => $updatedAt,
                        'created_at' => $createdAt, // User requested to update created_at also
                        'last_stage_changed_at' => $lastStageChangedAt,
                        'last_status_changed_at' => $lastStatusChangedAt,
                    ];
                    
                    // Maintain GHL ID in custom fields
                    if ($ghlOppId) {
                        $existingCustom = $opportunity ? ($opportunity->custom_fields ?? []) : [];
                        $existingCustom['ghl_opportunity_id'] = $ghlOppId;
                        $oppData['custom_fields'] = $existingCustom;
                    }
                    
                    if ($opportunity) {
                         $opportunity->fill($oppData);
                         $opportunity->timestamps = false; // Prevent Laravel from touching updated_at
                         $opportunity->saveQuietly();
                         $stats['updated']++;
                    } else {
                        // Manually set created_by since we are skipping events
                        $oppData['created_by'] = 1; 
                        
                        $opportunity = new \App\Models\Tenant\Opportunity($oppData);
                        $opportunity->timestamps = false; // Prevent Laravel from touching updated_at/created_at
                        $opportunity->saveQuietly();
                        $stats['created']++;
                    }

                    // Process Followers
                    if ($idxFollowers !== null && !empty($row[$idxFollowers])) {
                        $missingFollowers = $this->processFollowers($row[$idxFollowers], $opportunity);
                         if (!empty($missingFollowers)) {
                             foreach($missingFollowers as $mf) {
                                 // Track unique missing followers for summary
                                 if (!in_array($mf, $stats['followers_not_matched'])) {
                                     $stats['followers_not_matched'][] = $mf;
                                 }
                             }
                         }
                    }

                     // Process Notes
                    if ($idxNotes !== null && !empty($row[$idxNotes])) {
                        $stats['notes_started']++;
                         if ($this->processNotes($row[$idxNotes], $contact)) {
                             $stats['notes_added']++;
                         }
                    }

                    // Process Tags (Always run to add Source Tag)
                     $extraTags = ['GHL_' . $sourceLabel];
                     $csvTags = ($idxTags !== null && !empty($row[$idxTags])) ? $row[$idxTags] : '';
                     $this->processTags($csvTags, $opportunity, $extraTags);

                    } catch (\Exception $e) {
                        $stats['errors'][] = "File: " . basename($filePath) . " | Row: {$rowNumber} | Error: " . $e->getMessage();
                        $this->error("Error on Row {$rowNumber}: " . $e->getMessage());
                    }
                }
                fclose($handle);
            }
        }
        
        $report = [];
        $report[] = "--------------------------------------------------";
        $report[] = "Import Report for {$sourceLabel} (" . now()->toDateTimeString() . ")";
        $report[] = "--------------------------------------------------";
        $report[] = "Total Processed: " . $stats['total'];
        $report[] = "Created: " . $stats['created'];
        $report[] = "Updated: " . $stats['updated'];
        $report[] = "Notes Added: " . $stats['notes_added'];
        
        if (!empty($stats['stages_not_matched'])) {
            $report[] = "Stages Not Matched (Created New): " . count($stats['stages_not_matched']);
            $report[] = implode(', ', array_unique($stats['stages_not_matched']));
        }
        
        if (!empty($stats['statuses_not_matched'])) {
            $report[] = "Statuses Not Matched (Defaulted to Open/1): " . count($stats['statuses_not_matched']);
            $report[] = implode(', ', array_unique($stats['statuses_not_matched']));
        }

        if (!empty($stats['followers_not_matched'])) {
            $report[] = "Followers Not Matched: " . count($stats['followers_not_matched']);
            $report[] = implode(', ', array_unique($stats['followers_not_matched']));
        }

        if (!empty($stats['follow_ups_not_matched'])) {
            $report[] = "Follow Ups Not Matched: " . count($stats['follow_ups_not_matched']);
            $report[] = implode(', ', array_unique($stats['follow_ups_not_matched']));
        }

        if (!empty($stats['owners_not_matched'])) {
            $report[] = "Owners Not Matched: " . count($stats['owners_not_matched']);
            $report[] = implode(', ', array_unique($stats['owners_not_matched']));
        }

        if (!empty($stats['errors'])) {
            $report[] = "--------------------------------------------------";
            $report[] = "ERRORS ENCOUNTERED: " . count($stats['errors']);
            foreach ($stats['errors'] as $error) {
                $report[] = $error;
            }
        }

        $report[] = "--------------------------------------------------";
        
        // Output to Console and File
        $outputString = implode("\n", $report) . "\n\n";
        
        foreach ($report as $line) {
            $this->info($line);
        }
        
        $logPath = public_path('ghl_import_pipeline_report.txt');
        file_put_contents($logPath, $outputString, FILE_APPEND);
        $this->info("Report saved to: {$logPath}");
    }
    
    private function processTags($tagsString, $model, $extraTags = []) {
        $tagNames = [];
        if (!empty($tagsString)) {
             $tagNames = array_merge($tagNames, array_filter(array_map('trim', explode(',', $tagsString))));
        }
        
        if (!empty($extraTags)) {
            $tagNames = array_merge($tagNames, $extraTags);
        }
        
        $tagNames = array_unique($tagNames);

        if (!empty($tagNames)) {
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
        $missing = [];
        if (!empty($followersString)) {
             $followerNames = array_filter(array_map('trim', explode(',', $followersString)));
             $followerIds = [];
             foreach ($followerNames as $identifier) {
                 if (strtolower($identifier) === 'j daks') {
                     $identifier = 'Daks J';
                 }
                 
                 $emp = \App\Models\Tenant\Employee::where('id', $identifier)
                     ->orWhere('work_email', $identifier)
                     ->orWhere('personal_email', $identifier)
                     ->orWhereRaw("LOWER(CONCAT(first_name,' ',last_name)) = ?", [strtolower($identifier)])->first();
                 if ($emp) {
                     $followerIds[] = $emp->id;
                 } else {
                     $missing[] = $identifier;
                 }
             }
             if (!empty($followerIds) && method_exists($model, 'followers')) $model->followers()->syncWithoutDetaching($followerIds);
        }
        return $missing;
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
                 return true;
            }
        }
        return false;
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
