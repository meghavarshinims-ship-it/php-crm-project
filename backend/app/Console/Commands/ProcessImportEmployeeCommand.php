<?php

namespace App\Console\Commands;

use App\Imports\EmployeeImport;
use App\Models\ImportJob;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use Maatwebsite\Excel\Facades\Excel;
use App\Models\Company;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Config;
use App\Models\Tenant\Employee;
use App\Notifications\EmployeeFailedNotification;
use App\Notifications\EmployeeImportSuccessNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Console\Command;

class ProcessImportEmployeeCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'process-import-employee-jobs';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process pending employee import jobs per tenant';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $jobs = ImportJob::where('status', 0)
            ->where('type', ImportJob::TYPE_EMPLOYEE)
            ->orderBy('id')
            ->get();

        if ($jobs->isEmpty()) {
            $this->info('No pending employee import jobs found.');
            return Command::SUCCESS;
        }

        foreach ($jobs as $job) {
            $this->info("🚀 Processing Employee Job #{$job->id} for company ID {$job->company_id}");

            $masterCompany = Company::find($job->company_id);
            if (!$masterCompany) {
                $this->error("❌ Master company not found for job ID {$job->id}");
                continue;
            }

            // Mark job as "in progress"
            $job->status = 1;
            $job->save();

            // Switch to tenant DB
            Config::set('database.connections.tenant.database', $masterCompany->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            try {
                $import = new EmployeeImport($masterCompany);
                Excel::import($import, Storage::disk('public')->path($job->file_name));

                $this->handleImportFailures($import, $job, $masterCompany);

                $this->info("✅ Employee Job #{$job->id} completed.");
            } catch (\Throwable $e) {
                $job->status = 0;
                $job->save();
                $this->error("❌ Error processing job #{$job->id}: " . $e->getMessage());
            }

            DB::disconnect('tenant');
            DB::purge('tenant');
        }

        return Command::SUCCESS;
    }

    private function handleImportFailures($import, ImportJob $job, Company $masterCompany): void
    {
        $failures = $import->failures();

        $user = Employee::find($job->user_id);

        if ($failures->isEmpty()) {
            Notification::route(
                'mail',
                $user->work_email
            )->notify(new EmployeeImportSuccessNotification());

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

        $filename = 'failed-employees-' . now()->format('Y-m-d-H-i-s') . '-' . Str::uuid() . '.csv';
        $csvContent = $this->arrayToCsv($failedRows);
        Storage::disk('public')->put($filename, $csvContent);

        $job->failed_data_file = $filename;
        $job->save();

        Notification::route('mail', $user->work_email)
            ->notify(new EmployeeFailedNotification($filename));

        $this->warn("⚠️ Job #{$job->id} had " . count($failedRows) . " failed rows. Saved to {$filename}");
    }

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
