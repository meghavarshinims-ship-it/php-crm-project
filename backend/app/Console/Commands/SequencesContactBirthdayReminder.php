<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\TenantService;
use App\Services\EmailSequenceService;
use App\Models\Company;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class SequencesContactBirthdayReminder extends Command
{
    protected $signature = 'sequences:birthday-reminder
                            {--tenant= : Specific tenant ID or identifier to process}';

    protected $description = 'Process and send birthday reminder email sequences for all tenants';

    public function handle()
    {
        $this->info('🚀 Starting Birthday Reminder Email Sequence Processing...');
        $startTime = microtime(true);

        $tenantService   = app(TenantService::class);
        $sequenceService = app(EmailSequenceService::class);

        $tenantOption = $this->option('tenant');

        // Load selected tenant OR all tenants
        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)
                ->orWhere('identifier', $tenantOption)
                ->get()
            : Company::all();

        foreach ($tenants as $company) {
            try {
                // Switch DB
                DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                DB::reconnect('tenant');

                $this->info("🏢 Processing Tenant: {$company->name} ({$company->identifier})");

                // Prepare data
                $companyData = (object) [
                    'company_name' => $company->name,
                    'email'        => $company->email,
                    'year'         => date('Y'),
                ];

                // Process Birthday Reminder
                $sequenceService->BirthdayReminder($companyData);

                $this->info("✅ Completed processing for tenant: {$company->name}");
                Log::info('Birthday reminder sent for tenant', [
                    'tenant' => $company->identifier,
                ]);

            } catch (\Exception $e) {

                $this->error("❌ Error for tenant {$company->name}: " . $e->getMessage());

                Log::error('Birthday Reminder Processing Failed', [
                    'tenant' => $company->identifier,
                    'error'  => $e->getMessage(),
                    'trace'  => $e->getTraceAsString(),
                ]);
            }
        }

        $executionTime = round(microtime(true) - $startTime, 2);
        $this->info("🏁 All tenants processed in {$executionTime} seconds.");

        return Command::SUCCESS;
    }
}
