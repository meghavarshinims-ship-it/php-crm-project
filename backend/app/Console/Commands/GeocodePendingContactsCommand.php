<?php

namespace App\Console\Commands;

use App\Models\Company;
use App\Models\Tenant\Contact;
use App\Services\TenantService;
use App\Jobs\GeocodeTenantContactJob;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class GeocodePendingContactsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'contacts:geocode-pending {--limit=100} {--tenant= : The identifier of the tenant to process}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Find pending geocoding contacts across all tenants (or specific tenant) and dispatch jobs';

    /**
     * Execute the console command.
     */
    public function handle(TenantService $tenantService)
    {
        $this->info('Starting geocoding process for pending contacts...');
        $limit = $this->option('limit');
        $tenantIdentifier = $this->option('tenant');

        if ($tenantIdentifier) {
            $companies = Company::where('identifier', $tenantIdentifier)->get();
            if ($companies->isEmpty()) {
                $this->error("Tenant with identifier '{$tenantIdentifier}' not found.");
                return 1;
            }
            $this->info("Processing specific tenant: {$tenantIdentifier}");
        } else {
            $companies = Company::all();
        }

        foreach ($companies as $company) {
            $this->info("Scanning tenant: {$company->identifier}");

            if (!$company->database) {
                $this->warn("Skipping tenant {$company->identifier}: No database configuration found.");
                continue;
            }

            try {
                DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                DB::reconnect('tenant');

                $pendingContacts = Contact::where('geo_status', 'pending')
                    ->limit($limit)
                    ->pluck('id');

                if ($pendingContacts->isEmpty()) {
                    $this->line("No pending contacts for {$company->identifier}");
                    continue;
                }

                $this->info("Found {$pendingContacts->count()} pending contacts for {$company->identifier}. Dispatching jobs...");

                // Switch back to master BEFORE dispatching
                $tenantService->resetToMasterDatabase();

                foreach ($pendingContacts as $contactId) {
                    $this->info("Dispatching job for contact ID: {$contactId}");
                    GeocodeTenantContactJob::dispatch($company->id, $contactId);
                }

            } catch (\Exception $e) {
                $this->error("Failed to process tenant {$company->identifier}: " . $e->getMessage());
                Log::error("GeocodePendingContactsCommand: Tenant failed: {$company->identifier}. Error: " . $e->getMessage());
            } finally {
                $tenantService->resetToMasterDatabase();
            }
        }

        $this->info('Geocoding job dispatch complete.');
        return 0;
    }
}
