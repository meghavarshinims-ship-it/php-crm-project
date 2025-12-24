<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\TenantService;
use App\Services\EmailSequenceService;
use App\Models\Company;
use Illuminate\Support\Facades\Log;

class ProcessEmailSequences extends Command
{
    protected $signature = 'sequences:process 
                            {--tenant= : Specific tenant ID or identifier to process}';

    protected $description = 'Automatically process and send scheduled email sequences for all tenants';

    public function handle()
    {
        $this->info('🚀 Starting automated email sequence processing...');
        $startTime = microtime(true);

        $tenantService = app(TenantService::class);
        $sequenceService = app(EmailSequenceService::class);

        $tenantOption = $this->option('tenant');

        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)->orWhere('identifier', $tenantOption)->get()
            : Company::all();
        foreach ($tenants as $company) {
            try {
                \DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                \DB::reconnect('tenant');

                $this->info("🏢 Processing tenant: {$company->name} ({$company->identifier})");
                 $companyData = (object) [
                    'company_name' => $company->name,
                    'email' => $company->email,
                    'year' => date('Y'),
                ];
                $sequenceService->CronsendEmail($companyData);

                $this->info("✅ Completed email sequences for tenant: {$company->name}");
                //Log::info('Email sequences processed for tenant', ['tenant' => $company->identifier]);

            } catch (\Exception $e) {
                $this->error("❌ Error processing tenant {$company->name}: " . $e->getMessage());
                Log::error('Email sequence processing failed', [
                    'tenant' => $company->identifier,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $executionTime = round(microtime(true) - $startTime, 2);
        $this->info("🏁 All tenants processed in {$executionTime}s");

        return 0;
    }
}
