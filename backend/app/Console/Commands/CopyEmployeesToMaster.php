<?php
namespace App\Console\Commands;

use App\Models\Company;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CopyEmployeesToMaster extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'employees:copy-to-master 
                            {--company-id= : Copy employees from specific company only}
                            {--force : Force copy even if employee already exists}
                            {--dry-run : Show what would be copied without actually copying}';

    /**
     * The console command description.
     */
    protected $description = 'Copy all employees from tenant databases to master database';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🚀 Starting employee copy process...');
        
        $companyId = $this->option('company-id');
        $force = $this->option('force');
        $dryRun = $this->option('dry-run');
        
        if ($dryRun) {
            $this->warn('🔍 DRY RUN MODE - No data will be copied');
        }

        // Get companies to process
        $companies = $companyId 
            ? Company::where('id', $companyId)->get()
            : Company::get();

        if ($companies->isEmpty()) {
            $this->error('❌ No companies found to process');
            return Command::FAILURE;
        }

        $totalEmployees = 0;
        $successCount = 0;
        $errorCount = 0;
        $skippedCount = 0;

        foreach ($companies as $company) {
            $this->info("\n📊 Processing company: {$company->name} (ID: {$company->id})");
            
            try {
                $result = $this->processCompanyEmployees($company, $force, $dryRun);
                $totalEmployees += $result['total'];
                $successCount += $result['success'];
                $errorCount += $result['errors'];
                $skippedCount += $result['skipped'];
                
            } catch (\Exception $e) {
                $this->error("❌ Error processing company {$company->id}: " . $e->getMessage());
                Log::error('Error copying employees for company', [
                    'company_id' => $company->id,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                $errorCount++;
            } finally {
                // Ensure we close tenant connections
                $this->closeTenantConnection();
            }
        }

        // Summary
        $this->info("\n" . str_repeat('=', 50));
        $this->info('📊 COPY SUMMARY:');
        $this->info("   Total employees found: {$totalEmployees}");
        $this->info("   ✅ Successfully copied: {$successCount}");
        $this->info("   ⏭️  Skipped (already exists): {$skippedCount}");
        $this->info("   ❌ Errors: {$errorCount}");
        $this->info(str_repeat('=', 50));

        return $errorCount === 0 ? Command::SUCCESS : Command::FAILURE;
    }

    /**
     * Process employees for a specific company
     */
    private function processCompanyEmployees(Company $company, bool $force, bool $dryRun): array
    {
        $result = ['total' => 0, 'success' => 0, 'errors' => 0, 'skipped' => 0];

        try {
            // Close any existing tenant connection
            $this->closeTenantConnection();

            // Switch to tenant database
            $this->switchToTenantDatabase($company);

            // Check if employees table exists in tenant database
            if (!$this->tenantTableExists('employees')) {
                $this->warn("   ⚠️  Employees table does not exist in tenant database");
                return $result;
            }

            // Get all employees from tenant database
            $employees = DB::connection('tenant')
                ->table('employees')->get();

            $result['total'] = $employees->count();
            
            if ($employees->isEmpty()) {
                $this->info("   📝 No employees found in tenant database");
                return $result;
            }

            $this->info("   📝 Found {$employees->count()} employees to process");

            foreach ($employees as $employee) {
                try {
                    $copyResult = $this->copyEmployeeToMaster($employee, $company, $force, $dryRun);
                    
                    if ($copyResult === 'success') {
                        $result['success']++;
                        $this->line("   ✅ Copied: {$employee->first_name} {$employee->last_name} ({$employee->work_email})");
                    } elseif ($copyResult === 'skipped') {
                        $result['skipped']++;
                        $this->line("   ⏭️  Skipped: {$employee->first_name} {$employee->last_name} ({$employee->work_email})");
                    } else {
                        $result['errors']++;
                        $this->error("   ❌ Error: {$employee->first_name} {$employee->last_name} ({$employee->work_email})");
                    }

                } catch (\Exception $e) {
                    $result['errors']++;
                    $this->error("   ❌ Error copying employee {$employee->id}: " . $e->getMessage());
                    Log::error('Error copying individual employee', [
                        'company_id' => $company->id,
                        'employee_id' => $employee->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }

        } catch (\Exception $e) {
            $this->error("   ❌ Database error: " . $e->getMessage());
            throw $e;
        }

        return $result;
    }

    /**
     * Copy individual employee to master database
     */
    private function copyEmployeeToMaster(object $employee, Company $company, bool $force, bool $dryRun): string
{
    if ($dryRun) {
        return 'success'; // In dry run, always return success
    }

    // Check if employee already exists in master database
    $existingEmployee = DB::connection('mysql')
        ->table('employees')
        ->where('company_id', $company->id)
        ->where('tenant_employee_id', $employee->id)
        ->first();

    if ($existingEmployee && !$force) {
        return 'skipped';
    }

    // ✅ Validate and handle role_id
    $roleId = $this->validateRoleId($employee->role_id);

    // ✅ Validate and handle other foreign key IDs
    $countryId = $this->validateForeignKeyId('countries', $employee->country_id);
    $stateId = $this->validateForeignKeyId('states', $employee->state_id);
    $cityId = $this->validateForeignKeyId('cities', $employee->city_id);

    // Prepare employee data for master database
    $employeeData = [
        'company_id' => $company->id,
        'tenant_employee_id' => $employee->id,
        'username' => $employee->username,
        'password' => $employee->password,
        'first_name' => $employee->first_name,
        'last_name' => $employee->last_name,
        'work_email' => $employee->work_email,
        'personal_email' => $employee->personal_email,
        'mobile_no' => $employee->mobile_no,
        'work_phone_no' => $employee->work_phone_no,
        'country_id' => $countryId, // ✅ Validated ID
        'state_id' => $stateId,     // ✅ Validated ID
        'city_id' => $cityId,       // ✅ Validated ID
        'address' => $employee->address,
        'employee_id' => $employee->employee_id,
        'profile_picture' => $employee->profile_picture,
        'date_of_birth' => $employee->date_of_birth,
        'job_title' => $employee->job_title,
        'role_id' => $roleId,       // ✅ Validated role_id
        'salary_type' => $employee->salary_type,
        'current_pay' => $employee->current_pay,
        'salary_effective_date' => $employee->salary_effective_date,
        'emergency_first_name' => $employee->emergency_first_name,
        'emergency_last_name' => $employee->emergency_last_name,
        'emergency_relationship' => $employee->emergency_relationship,
        'emergency_email' => $employee->emergency_email,
        'emergency_mobile_no' => $employee->emergency_mobile_no,
        'is_active' => $employee->is_active ?? true,
        'created_at' => $employee->created_at,
        'updated_at' => $employee->updated_at,
        'deleted_at' => $employee->deleted_at,
        'record_status' => $employee->record_status ?? 1,
        'created_by' => $employee->created_by,
        'created_ip' => $employee->created_ip,
        'updated_by' => $employee->updated_by,
        'updated_ip' => $employee->updated_ip,
        'deleted_by' => $employee->deleted_by,
        'deleted_ip' => $employee->deleted_ip,
    ];

    try {
        if ($existingEmployee && $force) {
            // Update existing employee
            DB::connection('mysql')
                ->table('employees')
                ->where('id', $existingEmployee->id)
                ->update($employeeData);
        } else {
            // Insert new employee
            DB::connection('mysql')
                ->table('employees')
                ->insert($employeeData);
        }

        return 'success';

    } catch (\Exception $e) {
        Log::error('Error inserting/updating employee', [
            'company_id' => $company->id,
            'tenant_employee_id' => $employee->id,
            'employee_data' => $employeeData,
            'error' => $e->getMessage()
        ]);
        
        return 'error';
    }
}

    /**
     * Switch to tenant database
     */
    private function switchToTenantDatabase(Company $company): void
    {
        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');
    }

    /**
     * Close tenant database connection
     */
    private function closeTenantConnection(): void
    {
        DB::disconnect('tenant');
        DB::purge('tenant');
    }

    /**
     * Check if table exists in tenant database
     */
    private function tenantTableExists(string $tableName): bool
    {
        try {
            return DB::connection('tenant')
                ->getSchemaBuilder()
                ->hasTable($tableName);
        } catch (\Exception $e) {
            return false;
        }
    }
    /**
 * Validate role_id exists in master database
 */
private function validateRoleId($roleId): ?int
{
    if (empty($roleId)) {
        return null;
    }

    // Check if role exists in master database
    $roleExists = DB::connection('mysql')
        ->table('roles')
        ->where('id', $roleId)
        ->exists();

    if ($roleExists) {
        return $roleId;
    }

    // If role doesn't exist, create a mapping or use default
    return $this->getOrCreateRoleMapping($roleId);
}

/**
 * Get or create role mapping from tenant to master
 */
private function getOrCreateRoleMapping($tenantRoleId): ?int
{
    // Get tenant role details
    $tenantRole = DB::connection('tenant')
        ->table('roles')
        ->where('id', $tenantRoleId)
        ->first();

    if (!$tenantRole) {
        // If tenant role doesn't exist, return default role
        return $this->getDefaultRoleId();
    }

    // Check if similar role exists in master by slug or name
    $masterRole = DB::connection('mysql')
        ->table('roles')
        ->where(function($query) use ($tenantRole) {
            $query->where('slug', $tenantRole->slug)
                  ->orWhere('name', $tenantRole->name);
        })
        ->first();

    if ($masterRole) {
        return $masterRole->id;
    }

    // Create new role in master database
    return $this->createRoleInMaster($tenantRole);
}

/**
 * Create role in master database from tenant role
 */
private function createRoleInMaster(object $tenantRole): int
{
    try {
        $roleData = [
            'name' => $tenantRole->name,
            'slug' => $tenantRole->slug,
            'status' => $tenantRole->status ?? 'active',
            'description' => $tenantRole->description,
            'is_protected' => false, // New roles from tenant are not protected
            'created_at' => now(),
            'updated_at' => now(),
        ];

        $roleId = DB::connection('mysql')
            ->table('roles')
            ->insertGetId($roleData);

        $this->info("   📝 Created new role in master: {$tenantRole->name} (ID: {$roleId})");

        return $roleId;

    } catch (\Exception $e) {
        Log::error('Error creating role in master database', [
            'tenant_role' => $tenantRole,
            'error' => $e->getMessage()
        ]);

        // Return default role if creation fails
        return $this->getDefaultRoleId();
    }
}

/**
 * Get default role ID (General User)
 */
private function getDefaultRoleId(): int
{
    $defaultRole = DB::connection('mysql')
        ->table('roles')
        ->where('slug', 'general-user')
        ->orWhere('name', 'General User')
        ->first();

    return $defaultRole ? $defaultRole->id : 8; // Fallback to ID 8 as shown in your roles table
}

/**
 * Validate foreign key ID exists in master database
 */
private function validateForeignKeyId(string $tableName, $foreignId): ?int
{
    if (empty($foreignId)) {
        return null;
    }

    // Check if the table exists in master database
    if (!DB::connection('mysql')->getSchemaBuilder()->hasTable($tableName)) {
        return null;
    }

    // Check if the ID exists in master database
    $exists = DB::connection('mysql')
        ->table($tableName)
        ->where('id', $foreignId)
        ->exists();

    return $exists ? $foreignId : null;
}
}