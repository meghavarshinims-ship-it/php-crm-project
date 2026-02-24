<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Company;
use App\Services\TenantService;

class SeedTenants extends Command
{
    protected $signature = 'tenants:seed {--tenant=} {--class=Database\\Seeders\\Tenant\\DatabaseSeeder} {--force}';
    protected $description = 'Run seeders on all or a specific tenant database';

    public function handle()
    {
        $this->info('Starting tenant seeding...');
        $tenantService = app(TenantService::class);

        $tenantOption = $this->option('tenant');
        $seederClass = $this->option('class');

        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)->orWhere('identifier', $tenantOption)->get()
            : Company::whereNotNull('database_name')->get();

        foreach ($tenants as $company) {
            if (!$company->database) {
                $this->warn("Skipping tenant: {$company->identifier} - No database record found.");
                continue;
            }
            $this->info("Seeding for tenant: {$company->identifier}");
            try {
                \DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                \DB::reconnect('tenant');
                \Artisan::call('db:seed', [
                    '--database' => 'tenant',
                    '--class' => $seederClass,
                    '--force' => $this->option('force'),
                ]);
                $this->line(\Artisan::output());
            } catch (\Exception $e) {
                $this->error("Seeding failed for {$company->identifier}: {$e->getMessage()}");
            }
        }

        $this->info('Tenant seeding complete.');
        return 0;
    }
}
