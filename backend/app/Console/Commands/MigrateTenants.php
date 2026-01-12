<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Company;
use App\Services\TenantService;

class MigrateTenants extends Command
{
    protected $signature = 'tenants:migrate {--tenant=} {--force} {--rollback}';
    protected $description = 'Run or rollback migrations on all tenant databases';

    public function handle()
    {
        $this->info('Starting tenant migrations...');
        $tenantService = app(TenantService::class);

        $tenantOption = $this->option('tenant');
        $rollback = $this->option('rollback');

        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)->orWhere('identifier', $tenantOption)->get()
            : Company::all();

        foreach ($tenants as $company) {
            $this->info(($rollback ? "Rolling back" : "Migrating") . " for tenant: {$company->identifier}");
            
            if (!$company->database) {
                $this->warn("Skipping tenant {$company->identifier}: No database configuration found.");
                continue;
            }

            try {

                \DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                \DB::reconnect('tenant');

                if ($rollback) {
                    \Artisan::call('migrate:rollback', [
                        '--database' => 'tenant',
                        '--path' => 'database/migrations/tenant',
                        '--force' => $this->option('force'),
                    ]);
                } else {
                    \Artisan::call('migrate', [
                        '--database' => 'tenant',
                        '--path' => 'database/migrations/tenant',
                        '--force' => $this->option('force'),
                    ]);
                }
                $this->line(\Artisan::output());
            } catch (\Exception $e) {
                $this->error(($rollback ? "Rollback" : "Migration") . " failed for {$company->identifier}: {$e->getMessage()}");
            }
        }

        $this->info('Tenant migrations complete.');
        return 0;
    }
}
