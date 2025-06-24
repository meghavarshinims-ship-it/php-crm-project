<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Company;
use App\Services\TenantService;

class MigrateTenants extends Command
{
    protected $signature = 'tenants:migrate {--tenant=} {--force}';
    protected $description = 'Run migrations on all tenant databases';

    public function handle()
    {
        $this->info('Starting tenant migrations...');
        $tenantService = app(TenantService::class);

        $tenantOption = $this->option('tenant');

        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)->orWhere('subdomain', $tenantOption)->get()
            : Company::all();

        foreach ($tenants as $company) {
            $this->info("Migrating for tenant: {$company->subdomain}");
            try {

                \DB::purge('tenant');

                $tenantService->switchToTenantDatabase($company);

                \DB::reconnect('tenant');

                \Artisan::call('migrate', [
                    '--database' => 'tenant',
                    '--path' => 'database/migrations/tenant',
                    '--force' => $this->option('force'),
                ]);
                $this->line(\Artisan::output());
            } catch (\Exception $e) {
                $this->error("Migration failed for {$company->subdomain}: {$e->getMessage()}");
            }
        }

        $this->info('Tenant migrations complete.');
        return 0;
    }
}
