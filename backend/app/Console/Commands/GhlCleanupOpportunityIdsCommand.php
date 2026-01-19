<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class GhlCleanupOpportunityIdsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'ghl:cleanup-ids';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Removes GHL Opportunity IDs from the custom_fields column in opportunities table.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $tenantDb = 'archesconscrm_tenant_data_migration'; // Default or make argument
        \Config::set('database.connections.tenant.database', $tenantDb);
        DB::purge('tenant');
        DB::reconnect('tenant');
        $this->info("✅ Connected to tenant DB: {$tenantDb}");

        $this->info("Starting cleanup of GHL Opportunity IDs...");

        $opportunities = \App\Models\Tenant\Opportunity::whereNotNull('custom_fields->ghl_opportunity_id')->get();
        
        $count = $opportunities->count();
        $this->info("Found {$count} opportunities with GHL IDs.");

        if ($count === 0) {
            $this->info("Nothing to clean up.");
            return;
        }

        if (!$this->confirm("Are you sure you want to remove 'ghl_opportunity_id' from {$count} records? This cannot be undone and will prevent future import updates.")) {
            $this->info("Cleanup cancelled.");
            return;
        }

        $bar = $this->output->createProgressBar($count);
        $bar->start();

        foreach ($opportunities as $opp) {
            $custom = $opp->custom_fields;
            unset($custom['ghl_opportunity_id']);
            $opp->custom_fields = $custom;
            $opp->saveQuietly(); // Avoid changing updated_at/audits
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info("Successfully removed GHL IDs from {$count} opportunities.");
    }
}
