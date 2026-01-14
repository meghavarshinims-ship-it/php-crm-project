<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use App\Models\Tenant\Integration;
use App\Services\GmailLeadService;
use App\Services\OutlookLeadService;
use App\Services\TenantService;
use App\Models\Company;
use Illuminate\Support\Facades\Log;

class ProcessEmailLeadsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * The number of times the job may be attempted.
     */
    public $tries = 3;

    /**
     * The number of seconds the job can run before timing out.
     */
    public $timeout = 300;

    protected $tenantId;
    protected $employeeId;
    protected $source;
    protected $limit;
    protected $markRead;

    /**
     * Create a new job instance.
     */
    public function __construct(
        $tenantId = null,
        $employeeId = null,
        $source = null,
        $limit = 50,
        $markRead = true
    ) {
        $this->tenantId = $tenantId;
        $this->employeeId = $employeeId;
        $this->source = $source;
        $this->limit = $limit;
        $this->markRead = $markRead;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        Log::info('🚀 Starting automated email lead processing job...', [
            'tenant_id' => $this->tenantId,
            'employee_id' => $this->employeeId,
            'source' => $this->source,
        ]);

        $startTime = microtime(true);
        $tenantService = app(TenantService::class);

        $tenants = $this->tenantId
            ? Company::where('id', $this->tenantId)->orWhere('identifier', $this->tenantId)->get()
            : Company::all();

        foreach ($tenants as $company) {
            $this->processCompany($company, $tenantService, $startTime);
        }
    }

    /**
     * Process a single company/tenant
     */
    private function processCompany(Company $company, TenantService $tenantService, $startTime): void
    {
        $companyEmail = $company->email;

        try {
            \DB::purge('tenant');
            $tenantService->switchToTenantDatabase($company);
            \DB::reconnect('tenant');

            // Get integration record for company email (gmail or outlook)
            $integration = $this->getIntegrationByEmail($companyEmail);
            
            if (!$integration) {
                Log::info('⏭️ Skipping company - no Gmail/Outlook integration found for company email', [
                    'company_id' => $company->id,
                    'company_name' => $company->name ?? $company->identifier,
                    'email' => $companyEmail
                ]);
                return;
            }

            Log::info('📧 Company email has email integration, processing leads...', [
                'company_id' => $company->id,
                'email' => $companyEmail,
                'provider' => $integration->provider
            ]);

            // Get employee ID and source from integration
            $employeeId = $this->employeeId ?? $integration->master_id;
            $source = $this->source ?? $integration->provider;

            $results = $this->processLeadsForEmployee($employeeId, $source, $this->limit, $this->markRead);

            $executionTime = round(microtime(true) - $startTime, 2);

            Log::info('✅ Lead processing completed successfully!', [
                'company_id' => $company->id,
                'total_leads' => $results['total_leads'],
                'execution_time' => $executionTime . 's'
            ]);

        } catch (\Exception $e) {
            Log::error('❌ Lead processing failed', [
                'company_id' => $company->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            throw $e; // Re-throw to trigger retry mechanism
        }
    }

    /**
     * Get integration record by email from integration table
     */
    private function getIntegrationByEmail($email): ?Integration
    {
        return Integration::where(function($query) use ($email) {
                $query->where('connected_account', $email)
                      ->orWhere('account_identifier', $email)
                      ->orWhere('email_name', $email);
            })
            ->whereIn('provider', [Integration::PROVIDER_GMAIL, Integration::PROVIDER_OUTLOOK])
            ->first();
    }

    /**
     * Process leads for a specific employee based on source
     */
    private function processLeadsForEmployee($employeeId, $source, $limit = 50, $markRead = true): array
    {
        $totalLeads = 0;

        Log::info("� Processing leads for employee", [
            'employee_id' => $employeeId,
            'source' => $source
        ]);

        try {
            if ($source === Integration::PROVIDER_GMAIL) {
                $gmailService = new GmailLeadService($employeeId);
                $gmailService->setMarkAsRead($markRead);
                $leads = $gmailService->fetchLeads();
                $totalLeads = count($leads);

                Log::info("✅ Gmail leads processed", [
                    'employee_id' => $employeeId,
                    'leads_count' => $totalLeads
                ]);

            } elseif ($source === Integration::PROVIDER_OUTLOOK) {
                $outlookService = new OutlookLeadService($employeeId);
                $outlookService->setMarkAsRead($markRead);
                $leads = $outlookService->fetchLeads();
                $totalLeads = count($leads);

                Log::info("✅ Outlook leads processed", [
                    'employee_id' => $employeeId,
                    'leads_count' => $totalLeads
                ]);
            }

            // Update last sync time
            Integration::setValueForUser(
                $source,
                'last_sync_at',
                now()->toDateTimeString(),
                $employeeId
            );

        } catch (\Exception $e) {
            Log::error("❌ Lead processing failed", [
                'employee_id' => $employeeId,
                'source' => $source,
                'error' => $e->getMessage()
            ]);
        }

        return [
            'total_leads' => $totalLeads,
            'source' => $source
        ];
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        Log::error('ProcessEmailLeadsJob failed permanently', [
            'tenant_id' => $this->tenantId,
            'employee_id' => $this->employeeId,
            'error' => $exception->getMessage(),
            'trace' => $exception->getTraceAsString()
        ]);
    }
}
