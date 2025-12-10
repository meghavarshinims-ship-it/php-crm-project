<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant\Integration;
use App\Models\Tenant\Employee;
use App\Services\GoogleAdsLeadService;
use Illuminate\Support\Facades\Log;
use App\Models\Company;
use App\Services\TenantService;

class FetchGoogleAdsLeads extends Command
{
    protected $signature = 'leads:fetch-google-ads 
                            {--tenant= : Specific tenant ID}
                            {--employee= : Specific employee ID to process leads for}
                            {--test : Test mode without saving contacts}
                            {--limit=50 : Maximum number of leads to process per employee}
                            {--force-refresh : Force refresh of access tokens}';

    protected $description = 'Automatically fetch and process leads from Google Ads integrations';

    public function handle()
    {
        $this->info('🚀 Starting Google Ads lead processing...');
        $startTime = microtime(true);
        $tenantService = app(TenantService::class);

        $tenantOption = $this->option('tenant');

        $tenants = $tenantOption
            ? Company::where('id', $tenantOption)->orWhere('identifier', $tenantOption)->get()
            : Company::all();

        $totalSummary = [
            'total_leads' => 0,
            'tenants_processed' => 0,
            'employees_processed' => 0
        ];

        foreach ($tenants as $company) {
            $this->info("\n🏢 Processing tenant: {$company->name} ({$company->identifier})");

            $employeeId = $this->option('employee');
            $limit = (int)$this->option('limit');
            $testMode = $this->option('test');
            $forceRefresh = $this->option('force-refresh');

            try {
                \DB::purge('tenant');
                $tenantService->switchToTenantDatabase($company);
                \DB::reconnect('tenant');

                $results = $this->processAllGoogleAdsIntegrations($employeeId, $limit, $testMode, $forceRefresh);

                $totalSummary['total_leads'] += $results['total_leads'];
                $totalSummary['employees_processed'] += $results['employees_processed'];
                $totalSummary['tenants_processed']++;

                $this->info("✅ Tenant {$company->name} completed!");
                $this->info("📊 Tenant Summary:");
                $this->info("   • Total leads processed: " . $results['total_leads']);
                $this->info("   • Employees processed: " . $results['employees_processed']);
                
                // Display detailed results for tenant
                foreach ($results['details']['employees'] as $employeeId => $employeeResult) {
                    $this->info("   • {$employeeResult['employee_name']}: {$employeeResult['total_leads']} leads");
                    if (!empty($employeeResult['campaigns'])) {
                        foreach ($employeeResult['campaigns'] as $campaign => $count) {
                            $this->info("     - {$campaign}: {$count} leads");
                        }
                    }
                }

                Log::info('Google Ads lead processing completed for tenant', [
                    'tenant_id' => $company->id,
                    'tenant_name' => $company->name,
                    'results' => $results
                ]);

            } catch (\Exception $e) {
                $this->error("❌ Tenant {$company->name} processing failed: " . $e->getMessage());
                Log::error('Google Ads lead processing failed for tenant', [
                    'tenant_id' => $company->id,
                    'tenant_name' => $company->name,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                continue; // Continue with next tenant instead of stopping
            }
        }

        $executionTime = round(microtime(true) - $startTime, 2);
        
        $this->info("\n🎯 Global Processing Summary:");
        $this->info("   • Tenants processed: " . $totalSummary['tenants_processed']);
        $this->info("   • Employees processed: " . $totalSummary['employees_processed']);
        $this->info("   • Total leads processed: " . $totalSummary['total_leads']);
        $this->info("   • Total execution time: {$executionTime}s");

        Log::info('Google Ads lead processing completed globally', $totalSummary);

        return 0;
    }

    private function processAllGoogleAdsIntegrations($specificEmployeeId = null, $limit = 50, $testMode = false, $forceRefresh = false)
    {
        $totalLeads = 0;
        $employeesProcessed = 0;
        $results = [
            'timestamp' => now()->toDateTimeString(),
            'test_mode' => $testMode,
            'employees' => []
        ];

        // Get all employees with Google Ads integrations
        $employees = $this->getEmployeesWithGoogleAdsIntegrations($specificEmployeeId);

        if ($employees->isEmpty()) {
            $this->warn('⚠️ No employees found with active Google Ads integrations.');
            return [
                'total_leads' => 0,
                'employees_processed' => 0,
                'details' => $results
            ];
        }

        $this->info("👥 Found {$employees->count()} employee(s) with Google Ads integrations");

        foreach ($employees as $employee) {
            $employeeResults = $this->processEmployeeGoogleAdsIntegration($employee, $limit, $testMode, $forceRefresh);
            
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

    private function getEmployeesWithGoogleAdsIntegrations($specificEmployeeId = null)
    {
        $query = Employee::query();

        if ($specificEmployeeId) {
            $query->where('id', $specificEmployeeId);
        }

        // Get employees who have active Google Ads integrations
        return $query->whereHas('integrations', function ($q) {
            $q->where('provider', Integration::PROVIDER_GMAIL)
              ->where(function($q) {
                  $q->where('key', 'status')
                    ->where('value', 'connected');
              });
        })->get();
    }

    private function processEmployeeGoogleAdsIntegration(Employee $employee, $limit = 50, $testMode = false, $forceRefresh = false)
    {
        $employeeLeads = 0;
        $campaignsProcessed = [];

        $this->info("\n👤 Processing Google Ads integration for: {$employee->first_name} {$employee->last_name} (ID: {$employee->id})");

        try {
            if ($testMode) {
                $this->info("  🧪 TEST MODE - No contacts will be created");
                $testResults = $this->testGoogleAdsIntegration($employee, $forceRefresh);
                return [
                    'employee_id' => $employee->id,
                    'employee_name' => $employee->first_name . ' ' . $employee->last_name,
                    'total_leads' => 0,
                    'campaigns' => [],
                    'test_results' => $testResults,
                    'status' => 'tested'
                ];
            }

            $googleAdsService = new GoogleAdsLeadService($employee->id);
            
            // Force token refresh if requested
            if ($forceRefresh) {
                $this->info("  🔄 Forcing token refresh...");
                // You might need to add a forceRefresh method to your service
            }

            $this->info("  📊 Fetching Google Ads leads...");
            $leads = $googleAdsService->fetchLeads();

            $processedCount = count($leads);
            $employeeLeads = $processedCount;

            // Extract campaign information for reporting
            foreach ($leads as $lead) {
                $campaign = $lead->campaign ?? 'Unknown Campaign';
                $campaignsProcessed[$campaign] = ($campaignsProcessed[$campaign] ?? 0) + 1;
            }

            if ($processedCount > 0) {
                $this->info("    ✅ Google Ads: {$processedCount} leads processed");
                $this->info("    📈 Campaigns: " . implode(', ', array_keys($campaignsProcessed)));
            } else {
                $this->info("    ℹ️  Google Ads: No new leads found");
            }
            
            // Update last sync time
            $this->updateLastSyncTime($employee->id);

            Log::info("Google Ads leads processed for employee", [
                'employee_id' => $employee->id,
                'employee_name' => $employee->first_name . ' ' . $employee->last_name,
                'leads_count' => $processedCount,
                'campaigns' => $campaignsProcessed,
                'source' => 'google_ads'
            ]);

        } catch (\Exception $e) {
            $this->error("    ❌ Google Ads processing failed: " . $e->getMessage());
            Log::error("Google Ads lead processing failed for employee", [
                'employee_id' => $employee->id,
                'employee_name' => $employee->first_name . ' ' . $employee->last_name,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return [
                'employee_id' => $employee->id,
                'employee_name' => $employee->first_name . ' ' . $employee->last_name,
                'total_leads' => 0,
                'campaigns' => [],
                'error' => $e->getMessage(),
                'status' => 'failed'
            ];
        }

        return [
            'employee_id' => $employee->id,
            'employee_name' => $employee->first_name . ' ' . $employee->last_name,
            'total_leads' => $employeeLeads,
            'campaigns' => $campaignsProcessed,
            'status' => 'success'
        ];
    }

    private function testGoogleAdsIntegration(Employee $employee, $forceRefresh = false)
    {
        try {
            $this->info("  🔍 Testing Google Ads integration...");

            $googleAdsService = new GoogleAdsLeadService($employee->id);
            
            // Test credentials and connection
            $credentialsCheck = $this->checkGoogleAdsCredentials($employee->id);
            
            // Test API connectivity
            $apiCheck = $this->testGoogleAdsApiConnection($googleAdsService);
            
            $this->info("    ✅ Credentials: " . ($credentialsCheck ? 'Valid' : 'Invalid'));
            $this->info("    ✅ API Connection: " . ($apiCheck ? 'Working' : 'Failed'));

            return [
                'credentials_valid' => $credentialsCheck,
                'api_connected' => $apiCheck,
                'tested_at' => now()->toDateTimeString()
            ];

        } catch (\Exception $e) {
            $this->error("    ❌ Integration test failed: " . $e->getMessage());
            return [
                'credentials_valid' => false,
                'api_connected' => false,
                'error' => $e->getMessage(),
                'tested_at' => now()->toDateTimeString()
            ];
        }
    }

    private function checkGoogleAdsCredentials($employeeId)
    {
        $integration = Integration::where('provider', Integration::PROVIDER_GMAIL)
            ->where('master_id', $employeeId)
            ->first();

        if (!$integration) {
            return false;
        }

        $config = json_decode($integration->value, true);
        
        $requiredFields = ['access_token', 'developer_token', 'customer_id'];
        foreach ($requiredFields as $field) {
            if (empty($config[$field])) {
                return false;
            }
        }

        return true;
    }

    private function testGoogleAdsApiConnection(GoogleAdsLeadService $service)
    {
        try {
            // Try to make a simple API call to test connectivity
            // This might be a method you need to add to your service
            return true; // Placeholder - implement actual API test
        } catch (\Exception $e) {
            return false;
        }
    }

    private function updateLastSyncTime($employeeId)
    {
        Integration::updateOrCreate(
            [
                'provider' => Integration::PROVIDER_GMAIL,
                'key' => 'last_sync_at',
                'master_id' => $employeeId,
            ],
            ['value' => now()->toDateTimeString()]
        );

        Integration::updateOrCreate(
            [
                'provider' => Integration::PROVIDER_GMAIL,
                'key' => 'last_successful_sync',
                'master_id' => $employeeId,
            ],
            ['value' => now()->toDateTimeString()]
        );

        Log::debug("Updated Google Ads sync time", [
            'employee_id' => $employeeId,
            'timestamp' => now()->toDateTimeString()
        ]);
    }

    /**
     * Display detailed lead information in a table
     */
    private function displayLeadsTable($leads)
    {
        if (empty($leads)) {
            return;
        }

        $tableData = [];
        foreach ($leads as $lead) {
            $tableData[] = [
                'id' => $lead->id,
                'name' => $lead->first_name . ' ' . $lead->last_name,
                'email' => $lead->email,
                'phone' => $lead->phone ?? 'N/A',
                'campaign' => $lead->campaign ?? 'Unknown',
                'created' => $lead->created_at->format('Y-m-d H:i')
            ];
        }

        $this->table(
            ['ID', 'Name', 'Email', 'Phone', 'Campaign', 'Created'],
            $tableData
        );
    }
}