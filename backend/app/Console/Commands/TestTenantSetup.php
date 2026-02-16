<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\TenantService;
use Illuminate\Support\Str;

class TestTenantSetup extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'tenant:test-setup {identifier?}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Test tenant creation and cloning flow';

    /**
     * Execute the console command.
     */
    public function handle(TenantService $tenantService)
    {
        $identifier = $this->argument('identifier') ?? 'test_' . Str::random(5);
        $this->info("Testing tenant setup for identifier: $identifier");

        // Mock data for company
        $companyData = [
            'name' => "Test Company $identifier",
            'email' => "$identifier@example.com",
            'phone' => '1234567890',
            'identifier' => $identifier,
            'country_code' => 'US',
            'crm_type' => 'sales',
            'password' => \Illuminate\Support\Facades\Hash::make('password123'), // Hashed as requested
            'category_id' => 1,
             'address' => '123 Test St, Test City, TS 12345'
        ];
        
        // Mock data for user/admin
        $userData = [
            'name' => "Admin $identifier",
            'email' => "$identifier@example.com",
            'password' => \Illuminate\Support\Facades\Hash::make('password123'), // Hashed as requested
        ];

        // Mock data for employee
        $employeeData = [
            'username' => $identifier, // Simple username
             'password' => \Illuminate\Support\Facades\Hash::make('password123'), // Hashed as requested
             'work_email' => "$identifier@example.com",
             'first_name' => 'Test',
             'last_name' => 'Admin',
             'mobile_no' => '1234567890',
             'job_title' => 'System Administrator'
        ];

        try {
            $this->info("Starting tenant creation process...");
            $this->info("This will trigger database cloning if 'archescrm_tenent_1' exists.");
            $this->info("If cloning succeeds, migrations will be SKIPPED.");
            
            $startTime = microtime(true);
            
            $result = $tenantService->createCompanyWithTenant($companyData, $userData, $employeeData);
            
            $endTime = microtime(true);
            $duration = round($endTime - $startTime, 2);

            $this->info("--------------------------------------------------");
            $this->info("Verify Result:");
            $this->info("Tenant created successfully in {$duration} seconds!");
            $this->info("Company Name: " . $result['company']->name);
            $this->info("Database: " . $result['company']->database_name);
            $this->info("Identifier: " . $result['company']->identifier);
            $this->info("--------------------------------------------------");

        } catch (\Exception $e) {
            $this->error("Tenant setup failed: " . $e->getMessage());
            $this->error($e->getTraceAsString());
        }
    }
}
