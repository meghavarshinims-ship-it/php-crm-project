<?php

namespace App\Console\Commands;

use App\Models\Company;
use App\Models\ImportJob;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Notification;
use App\Imports\ContactImport;
use App\Models\Tenant\Employee;
use App\Notifications\ContactImportSuccessNotification;
use App\Notifications\ImportFailedNotification;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use Maatwebsite\Excel\Facades\Excel;
use Illuminate\Support\Facades\DB;
use Illuminate\Console\Command;

class ProcessImportContactCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'process-import-contact-jobs';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process pending import jobs contacts per tenant';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $jobs = ImportJob::where('status', 0)
            ->where("type", ImportJob::TYPE_CONTACT)
            ->orderBy('id')
            ->get();

        if ($jobs->isEmpty()) {
            $this->info('No pending import jobs found.');
            return Command::SUCCESS;
        }

        foreach ($jobs as $job) {
            $this->info("🚀 Processing Job #{$job->id} ({$job->type}) for company ID {$job->company_id}");

            $masterCompany = Company::find($job->company_id);

            if (!$masterCompany) {
                $this->error("❌ Master company not found for job ID {$job->id}");
                continue;
            }

            $job->status = 1;
            $job->save();

            Config::set('database.connections.tenant.database', $masterCompany->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            try {
                // $import = new ContactImport($job);
                
                // Excel::import($import, Storage::disk('public')->path($job->file_name));
                
                $importer = new \App\Imports\ContactImport($job);
                $importer->import(Storage::disk('public')->path($job->file_name));

                // Handle failures using extracted method
                $this->handleImportFailures($import, $job, $masterCompany);

                // Mark job complete
                // $job->status = 1;
                // $job->save();

                $this->info("✅ Job #{$job->id} completed.");
            } catch (\Throwable $e) {
                $job->status = 0;
                $job->save();
                $this->error("❌ Error processing job #{$job->id}: " . $e->getMessage());
            }

            DB::disconnect('tenant');
            DB::purge('tenant');
        }
    }

    /**
     * Handle failed rows from import — same as old controller logic.
     */
    private function handleImportFailures($import, ImportJob $job, Company $masterCompany): void
    {
        $user = Employee::find($job->user_id);
        
        $failures = $import->failures();

        if ($failures->isEmpty()) {
            Notification::route(
                'mail',
                $user->work_email
            )->notify(new ContactImportSuccessNotification());

            return;
        }

        $failedRows = [];

        foreach ($failures as $failure) {
            $rowNumber = $failure->row();
            $rowValues = $failure->values();

            if (!isset($failedRows[$rowNumber])) {
                $failedRows[$rowNumber] = $rowValues;
                $failedRows[$rowNumber]['error'] = implode(', ', $failure->errors());
            } else {
                $failedRows[$rowNumber]['error'] .= ', ' . implode(', ', $failure->errors());
            }
        }

        $failedRows = array_values($failedRows);

        // Generate failed CSV filename (same format as before)
        $filename = 'failed-contacts-' . now()->format('Y-m-d-H-i-s') . '-' . Str::uuid() . '.csv';

        // Convert to CSV string
        $csvContent = $this->arrayToCsv($failedRows);

        // Store in public disk
        Storage::disk('public')->put($filename, $csvContent);

        // Save failed file path in job
        $job->failed_data_file = $filename;
        $job->save();

        // Send notification to company owner or related user
        Notification::route(
            'mail', 
            $user->work_email
        )->notify(new ImportFailedNotification($filename));

        $this->warn("⚠️ Job #{$job->id} had " . count($failedRows) . " failed rows. Saved to {$filename}");
    }

    /**
     * Convert array to CSV format string
     */
    private function arrayToCsv(array $array): string
    {
        $handle = fopen('php://temp', 'r+');

        if (isset($array[0])) {
            fputcsv($handle, array_keys($array[0]));
        }

        foreach ($array as $row) {
            fputcsv($handle, $row);
        }

        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        return $csv;
    }
}
