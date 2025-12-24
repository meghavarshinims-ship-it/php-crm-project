<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant\Integration;
use App\Models\Tenant\Employee;
use App\Services\GmailLeadService;
use App\Services\OutlookLeadService;
use Illuminate\Support\Facades\Log;
use App\Models\Company;
use App\Services\TenantService;
class ProcessEmailLeads extends Command
{
    //docker compose up -d --build
    protected $signature = 'leads:process 
                            {--tenant= : Specific tenant ID}
                            {--employee= : Specific employee ID to process leads for}
                            {--source= : Specific source (gmail/outlook) to process}
                            {--limit=50 : Maximum number of emails to process per source}
                            {--mark-read=true : Mark emails as read after processing}';

    protected $description = 'Automatically fetch and process leads from email integrations';

    public function handle()
    {
        $this->info('🚀 Starting automated email lead processing...');
        $startTime = microtime(true);
        $tenantService = app(TenantService::class);

        $tenantOption = $this->option('tenant');

        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)->orWhere('identifier', $tenantOption)->get()
            : Company::all();
        foreach ($tenants as $company) {

            $employeeId = $this->option('employee');
            $source = $this->option('source');
            $limit = (int)$this->option('limit');
            $markRead = $this->option('mark-read') === 'true';

            try {
                \DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                \DB::reconnect('tenant');
                $results = $this->processAllIntegrations($employeeId, $source, $limit, $markRead);

                $executionTime = round(microtime(true) - $startTime, 2);
                
                $this->info('✅ Lead processing completed successfully!');
                $this->info("📊 Summary:");
                $this->info("   • Total leads processed: " . $results['total_leads']);
                $this->info("   • Employees processed: " . $results['employees_processed']);
                $this->info("   • Execution time: {$executionTime}s");
                
                // Display detailed results
                foreach ($results['details']['employees'] as $employeeId => $employeeResult) {
                    $this->info("   • {$employeeResult['employee_name']}: {$employeeResult['total_leads']} leads");
                    foreach ($employeeResult['sources'] as $source => $count) {
                        $this->info("     - {$source}: {$count} leads");
                    }
                }

                Log::info('Email lead processing completed', $results);

            } catch (\Exception $e) {
                $this->error('❌ Lead processing failed: ' . $e->getMessage());
                Log::error('Email lead processing failed', [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                return 1;
            }
        }

        return 0;
    }

    private function processAllIntegrations($specificEmployeeId = null, $specificSource = null, $limit = 50, $markRead = true)
    {
        $totalLeads = 0;
        $employeesProcessed = 0;
        $results = [
            'timestamp' => now()->toDateTimeString(),
            'employees' => []
        ];

        // Get all employees with email integrations
        $employees = $this->getEmployeesWithEmailIntegrations($specificEmployeeId);

        if ($employees->isEmpty()) {
            $this->warn('⚠️ No employees found with active email integrations.');
            return [
                'total_leads' => 0,
                'employees_processed' => 0,
                'details' => $results
            ];
        }

        $this->info("👥 Found {$employees->count()} employee(s) with email integrations");

        foreach ($employees as $employee) {
            $employeeResults = $this->processEmployeeIntegrations($employee, $specificSource, $limit, $markRead);
            
            $totalLeads += $employeeResults['total_leads'];
            $employeesProcessed++;
            
            $results['employees'][$employee->id] = $employeeResults;
        }

        return [
            'total_leads' => $totalLeads,
            'employees_processed' => $employeesProcessed,
            'details' => $results
        ];
    }

    private function getEmployeesWithEmailIntegrations($specificEmployeeId = null)
    {
        $query = Employee::query();

        if ($specificEmployeeId) {
            $query->where('id', $specificEmployeeId);
        }

        // Get employees who have active Gmail or Outlook integrations
        return $query->where(function($q) {
            $q->whereHas('integrations', function ($q) {
                $q->where('provider', Integration::PROVIDER_GMAIL);
            })->orWhereHas('integrations', function ($q) {
                $q->where('provider', Integration::PROVIDER_OUTLOOK);
            });
        })->get();
    }

    private function processEmployeeIntegrations(Employee $employee, $specificSource = null, $limit = 50, $markRead = true)
    {
        $employeeLeads = 0;
        $sourcesProcessed = [];

        $this->info("\n👤 Processing integrations for: {$employee->first_name} {$employee->last_name} (ID: {$employee->id})");

        // Process Gmail leads
        if (!$specificSource || $specificSource === 'gmail') {
            if ($this->hasIntegration($employee->id, Integration::PROVIDER_GMAIL)) {
                $gmailLeads = $this->processGmailLeads($employee, $limit, $markRead);
                $employeeLeads += $gmailLeads;
                $sourcesProcessed['gmail'] = $gmailLeads;
            }
        }

        // Process Outlook leads
        if (!$specificSource || $specificSource === 'outlook') {
            if ($this->hasIntegration($employee->id, Integration::PROVIDER_OUTLOOK)) {
                $outlookLeads = $this->processOutlookLeads($employee, $limit, $markRead);
                $employeeLeads += $outlookLeads;
                $sourcesProcessed['outlook'] = $outlookLeads;
            }
        }

        // Update last sync time for all processed integrations
        $this->updateLastSyncTimes($employee->id, array_keys($sourcesProcessed));

        Log::info("Employee integration processing completed", [
            'employee_id' => $employee->id,
            'employee_name' => $employee->first_name . ' ' . $employee->last_name,
            'leads_processed' => $employeeLeads,
            'sources' => $sourcesProcessed
        ]);

        return [
            'employee_id' => $employee->id,
            'employee_name' => $employee->first_name . ' ' . $employee->last_name,
            'total_leads' => $employeeLeads,
            'sources' => $sourcesProcessed
        ];
    }

    private function processGmailLeads(Employee $employee, $limit = 50, $markRead = true)
    {
        try {
            $this->info("  📧 Processing Gmail leads...");

            $gmailService = new GmailLeadService($employee->id);
            $gmailService->setMarkAsRead($markRead);
            $leads = $gmailService->fetchLeads();

            $processedCount = count($leads);
            
            if ($processedCount > 0) {
                $this->info("    ✅ Gmail: {$processedCount} leads processed");
            } else {
                $this->info("    ℹ️  Gmail: No new leads found");
            }
            
            Log::info("Gmail leads processed", [
                'employee_id' => $employee->id,
                'leads_count' => $processedCount,
                'source' => 'gmail'
            ]);

            return $processedCount;

        } catch (\Exception $e) {
            $this->error("    ❌ Gmail processing failed: " . $e->getMessage());
            Log::error("Gmail lead processing failed for employee", [
                'employee_id' => $employee->id,
                'error' => $e->getMessage()
            ]);
            return 0;
        }
    }

    private function processOutlookLeads(Employee $employee, $limit = 50, $markRead = true)
    {
        try {
            $this->info("  📧 Processing Outlook leads...");

            $outlookService = new OutlookLeadService($employee->id);
            $outlookService->setMarkAsRead($markRead);
            $leads = $outlookService->fetchLeads();

            $processedCount = count($leads);
            
            if ($processedCount > 0) {
                $this->info("    ✅ Outlook: {$processedCount} leads processed");
            } else {
                $this->info("    ℹ️  Outlook: No new leads found");
            }
            
            Log::info("Outlook leads processed", [
                'employee_id' => $employee->id,
                'leads_count' => $processedCount,
                'source' => 'outlook'
            ]);

            return $processedCount;

        } catch (\Exception $e) {
            $this->error("    ❌ Outlook processing failed: " . $e->getMessage());
            Log::error("Outlook lead processing failed for employee", [
                'employee_id' => $employee->id,
                'error' => $e->getMessage()
            ]);
            return 0;
        }
    }

    private function hasIntegration($employeeId, $provider)
    {
        $integrations = Integration::where('provider', $provider)
            ->where('master_id', $employeeId)
            ->count();
        return $integrations;
    }

    private function updateLastSyncTimes($employeeId, $sources)
    {
        foreach ($sources as $source) {
            Integration::setValueForUser(
                $source,
                'last_sync_at',
                now()->toDateTimeString(),
                $employeeId
            );
            
            Log::debug("Updated last sync time", [
                'employee_id' => $employeeId,
                'source' => $source,
                'timestamp' => now()->toDateTimeString()
            ]);
        }
    }
}