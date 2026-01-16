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
            // Check if file is empty or just header?
            // "Business Cold.csv" had stage names.
            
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
            $pipeline = \App\Models\Tenant\Pipline::where('name', $pipelineName)->first();
            if (!$pipeline) {
                $this->warn("Pipeline not found for file: {$pipelineName}. Creating...");
                $pipeline = \App\Models\Tenant\Pipline::create(['name' => $pipelineName]);
            }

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
                $idxValue = $headerMap['value'] ?? $headerMap['opportunity value'] ?? null;
                $idxSource = $headerMap['source'] ?? null;

                while (($row = fgetcsv($handle)) !== false) {
                    // Identify Contact
                    $email = $row[$idxEmail] ?? null;
                    $phone = $row[$idxPhone] ?? null;
                    $contactName = $row[$idxContactName] ?? null;
                    
                    $contact = null;
                    if (!empty($email)) $contact = \App\Models\Tenant\Contact::where('email', $email)->first();
                    if (!$contact && !empty($phone)) $contact = \App\Models\Tenant\Contact::where('phone_no', $phone)->first();
                    
                    if (!$contact) {
                         // Potentially loose match by name? Or skip.
                         // For now, skip if no matching contact found.
                         continue; 
                    }
                    
                    // Stage
                    $stageName = $idxStage !== null ? $this->sanitizeUtf8($row[$idxStage] ?? '') : '';
                    $stage = null;
                    if (!empty($stageName)) {
                        $stage = \App\Models\Tenant\OpportunityStage::where('pipline_id', $pipeline->id)
                                    ->where('name', $stageName)->first();
                        // If stage missing (maybe mismatch in spelling), fallback or create?
                        if (!$stage) {
                             $stage = \App\Models\Tenant\OpportunityStage::create(['name' => $stageName, 'pipline_id' => $pipeline->id]);
                        }
                    }

                    // Status
                    $statusName = $idxStatus !== null ? ($row[$idxStatus] ?? 'Open') : 'Open';
                    // Map Status String to ID? Assuming OpportunityStatus table exists or enum.
                    // Previous code used OpportunityStatus table.
                    $statusId = 1; // Default
                    if ($statusName) {
                        $opStatus = \App\Models\Tenant\OpportunityStatus::where('status', $statusName)->first();
                        if ($opStatus) $statusId = $opStatus->id;
                    }

                    // Owner
                    $ownerId = 1;
                    // ... owner lookup logic if needed ...

                    // Opportunity Name
                    $oppName = $idxOppName !== null ? ($row[$idxOppName] ?? '') : '';
                    if (empty($oppName)) $oppName = ($contactName ?: 'Unknown') . ' Opportunity';

                    $contact->update(['pipline_id' => $pipeline->id]);

                    \App\Models\Tenant\Opportunity::updateOrCreate(
                        [
                            'contact_id' => $contact->id,
                            'pipline_id' => $pipeline->id,
                            // 'opportunity_name' => $oppName // Use name as key? Or just create multiple? 
                            // Usually unique per pipeline/contact? 
                            // Let's use name + contact for uniqueness.
                        ],
                        [
                            'opportunity_name' => $oppName,
                            'opportunity_stage_id' => $stage ? $stage->id : null,
                            'opportunity_status_id' => $statusId,
                            'amount' => $idxValue !== null ? ($row[$idxValue] ?? 0) : 0,
                            'owner_id' => $ownerId,
                            'status' => $statusName,
                            'updated_at' => now(),
                        ]
                    );
                }
                fclose($handle);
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
