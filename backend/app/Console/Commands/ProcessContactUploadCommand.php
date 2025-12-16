<?php

namespace App\Console\Commands;

use App\Models\Tenant\ContactUpload;
use App\Jobs\ProcessContactUpload;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ProcessContactUploadCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'process-contact-upload-jobs';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process pending contact upload jobs';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Get all active companies from master database
        $companies = \App\Models\Company::get();

        if ($companies->isEmpty()) {
            $this->info('No active companies found.');
            return Command::SUCCESS;
        }

        $this->info("Found {$companies->count()} active company(ies).");

        foreach ($companies as $company) {
            $this->info("� Checking company: {$company->name} (DB: {$company->database_name})");

            // Configure tenant database for this company
            config(['database.connections.tenant.database' => $company->database_name]);
            DB::purge('tenant');
            DB::reconnect('tenant');

            try {
                // Get queued uploads from this tenant database
                $uploads = ContactUpload::where('processing_status', 'queued')
                    ->orderBy('id')
                    ->get();

                if ($uploads->isEmpty()) {
                    $this->info("  No queued uploads for {$company->name}");
                    continue;
                }

                $this->info("  Found {$uploads->count()} queued upload(s) for {$company->name}");

                foreach ($uploads as $upload) {
                    $this->info("  🚀 Processing Upload #{$upload->id} - {$upload->file_name}");

                    try {
                        // Process the job directly (no queue)
                        $job = new ProcessContactUpload($upload);
                        $job->handle();
                        
                        $this->info("  ✅ Upload #{$upload->id} completed.");
                    } catch (\Throwable $e) {
                        $upload->processing_status = 'failed';
                        $upload->save();
                        
                        $this->error("  ❌ Error processing upload #{$upload->id}: " . $e->getMessage());
                    }
                }
            } catch (\Throwable $e) {
                $this->error("  ❌ Error accessing database for {$company->name}: " . $e->getMessage());
            }

            // Disconnect tenant database
            DB::disconnect('tenant');
            DB::purge('tenant');
        }

        $this->info('All companies processed.');
        return Command::SUCCESS;
    }
}
