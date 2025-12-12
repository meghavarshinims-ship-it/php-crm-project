<?php
namespace App\Console\Commands;

use App\Services\LeadProcessingService;
use Illuminate\Console\Command;
use App\Services\TenantService;
use App\Models\Company;
class ProcessWebhookLeads extends Command
{
    protected $signature = 'webhookleads:process {--tenant= : Specific tenant ID}';
    protected $description = 'Process unprocessed webhook leads';

    public function handle(LeadProcessingService $service)
    {
        $this->info('Processing webhook leads...');
        $tenantService = app(TenantService::class);

        $tenantOption = $this->option('tenant');

        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)->orWhere('identifier', $tenantOption)->get()
            : Company::all();
        foreach ($tenants as $company) {
            \DB::purge('tenant');
            $tenantService->switchToTenantDatabase($company);
            \DB::reconnect('tenant');
            $result = $service->processUnprocessedLeads();
            $this->info("{$company->name} - Completed - Processed: {$result['processed']}, Failed: {$result['failed']}");
        }
        
        
        return Command::SUCCESS;
    }
}