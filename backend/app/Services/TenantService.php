<?php

namespace App\Services;

use App\Constants\Role;
use App\Models\Company;
use App\Models\CompanyDatabase;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Calendar;
use App\Models\Tenant\Filesentry;
use App\Models\User;
use App\Models\Tenant\TenantUser;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;
use Exception;

class TenantService
{
    protected DatabaseService $databaseService;
    protected SubdomainService $subdomainService;
    protected bool $isProduction;
    protected bool $useSubdomainForTenant;

    public function __construct(DatabaseService $databaseService, SubdomainService $subdomainService)
    {
        $this->databaseService = $databaseService;
        $this->subdomainService = $subdomainService;
        $this->isProduction = $this->isProductionEnvironment();
        $this->useSubdomainForTenant = filter_var(env('USE_SUBDOMAIN_FOR_TENANT', false), FILTER_VALIDATE_BOOLEAN);
    }

    /**
     * Determine if we're in production environment
     */
    protected function isProductionEnvironment(): bool
    {
        return config('app.env') === 'production';
    }

    /**
     * Check if we're on shared hosting
     */
    protected function isSharedHosting(): bool
    {
        return !empty(getenv('CPANEL_USER')) ||
               strpos(getcwd(), '/public_html/') !== false ||
               file_exists('/usr/local/cpanel');
    }

    private function registerOnNinjaSupport($company)
    {
        $envValue = config('app.env', 'production');

        if ($envValue !== 'production') {
            return null;
        }

        try {
            $payload = [
                'authKey'      => env('NINJASUPPORT_AUTH_KEY'),
                'company_name' => $company->name,
                'domain_name'  => $company->identifier,
                'name'         => $company->name,
                'email'        => $company->email,
            ];

            // Log the request
            Log::info('NinjaSupport API Request', $payload);

            $response = Http::asForm()->post(env("NINJASUPPORT_API_URL"), $payload);

            // Log the raw response
            Log::info('NinjaSupport API Response', [
                'status_code' => $response->status(),
                'body' => $response->body()
            ]);

            if ($response->successful() && $response->json('status') === true) {
                $data = $response->json();
                $organization = $data['organization'] ?? null;

                return [
                    'company_id' => $organization['com_id'] ?? null,
                    'apikey'     => $organization['apikey'] ?? null,
                ];
            }

            return null;

        } catch (\Exception $e) {
            Log::error('NinjaSupport API Exception', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return null;
        }
    }

    private function registerOnGotincite($company)
    {
        $envValue = config('app.env', 'production');

        if ($envValue !== 'production') { 
            return null;
        }

        try {
            $payload = [
                'company_name' => $company->name,
                'domain_name'  => preg_replace('/[^a-zA-Z]/', '', $company->identifier),
                'email'        => $company->email,
                'page'         => 'account',
                'authKey'      => env('GOTINCITE_AUTH_KEY'),
                'mobile'       => $company->phone ?? '',
            ];

            // Log what we are sending
            Log::info('Gotincite API Request', $payload);

            $response = Http::asForm()->post(env('GOTINCITE_API_URL'), $payload);

            // Log raw response
            Log::info('Gotincite API Response', [
                'status_code' => $response->status(),
                'body' => $response->body()
            ]);

            if ($response->successful() && $response->json('status') === 'success') {
                return [
                    'company_id' => $response->json('company.company_id'),
                    'apikey'     => $response->json('company.apikey'),
                    'identifier' => preg_replace('/[^a-zA-Z]/', '', $company->identifier)
                ];
            }

            return null;

        } catch (\Exception $e) {
            // Log exceptions
            Log::error('Gotincite API Exception', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return null;
        }
    }

    public function createCompanyWithTenant(array $companyData, array $userData, array $employeeData): array
    {
        // Generate unique identifiers first
        $slug = Str::slug($companyData['name']);
        // Use existing identifier if company ID exists (already registered), otherwise generate new unique one
        $identifier = (!empty($companyData['id'])) 
            ? $companyData['identifier'] 
            : $this->generateUniqueSubdomain($companyData['identifier']);
        $databaseName = $this->generateDatabaseName($slug);
         $action_type = !empty($companyData['id']) ? 'update' : 'create';

        // Step 1: Create tenant database OUTSIDE transaction first
        try {
            $dbCredentials = $this->databaseService->createTenantDatabase($databaseName);

        } catch (Exception $e) {
            \Log::error('Step 1 failed OUTSIDE transaction: ' . $e->getMessage());
            throw $e;
        }

        // do not create subdomain, instead use tenant identifier after url abc.com/{tenant_id} here tenant_id is the identifier
        // Step 2: Setup subdomain OUTSIDE transaction
        if ($this->useSubdomainForTenant) {
            try {
                $subdomainResult = $this->subdomainService->createSubdomain($identifier);
            } catch (Exception $e) {
                \Log::error('Step 5 failed OUTSIDE transaction: ' . $e->getMessage());
                // Cleanup database if subdomain creation fails
                $this->databaseService->dropDatabase($databaseName);
                throw $e;
            }
        }

        // Now do the main transaction for database records
        $result = DB::connection('mysql')->transaction(function () use ($companyData, $userData, $slug, $identifier, $databaseName, $dbCredentials, $employeeData) {

            // Step 1: Create company - use the actual database name returned from service
            $actualDatabaseName = $dbCredentials['database'] ?? $databaseName;
            $companyPayload = [
                'name'          => $companyData['name'],
                'slug'          => $slug,
                'identifier'    => $identifier,
                'database_name' => $actualDatabaseName,
                'email'         => $companyData['email'],
                'phone'         => $companyData['phone'] ?? null,
                'address'       => $companyData['address'] ?? null,
                'status'        => 'active',
                'country_code'  => $companyData['country_code'] ?? null,
                'crm_type'      => $companyData['crm_type'] ?? null,
                'category_id'   => $companyData['category_id'] ?? null,
                'timezone_id'   => $companyData['timezone_id'] ?? null,
            ];

            // Step 2: Create or Update Company
            if (!empty($companyData['id'])) {
                $company = Company::on('mysql')->updateOrCreate(
                    ['id' => $companyData['id']], // condition
                    $companyPayload               // values
                );
            } else {
                $company = Company::on('mysql')->create($companyPayload);
            }
            // Call Gotincite API
            $gotincite = $this->registerOnGotincite($company);

            if ($gotincite) {
                $company->gotincite_company_id = $gotincite['company_id'];
                $company->gotincite_apikey     = $gotincite['apikey'];
                $company->gotincite_email      = $companyData['email'];
                $company->gotincite_username   = $gotincite['identifier'];
                $company->save();
            }

            //Call Ninja Support
            $ninjaSupport = $this->registerOnNinjaSupport($company);

            if ($ninjaSupport) {
                $company->ninja_support_company_id = $ninjaSupport['company_id'];
                $company->ninja_support_apikey     = $ninjaSupport['apikey'];
                $company->ninja_support_name = $companyData['name'];
                $company->ninja_support_email     = $companyData['email'];
                $company->save();
            }

            // Step 2: Store database credentials
            try {
                CompanyDatabase::on('mysql')->create([
                    'company_id' => $company->id,
                    'database_name' => $actualDatabaseName, // Full name with prefix if production
                    'host' => $dbCredentials['host'],
                    'username' => $dbCredentials['username'], // Full username with prefix if production
                    'password' => encrypt($dbCredentials['password']),
                    'port' => $dbCredentials['port']
                ]);

            } catch (Exception $e) {
                \Log::error('Step 2 failed: ' . $e->getMessage());
                throw $e;
            }


            // Step 3: Create parent user
            try {
                // If company ID exists, password should already be hashed
                $password = !empty($companyData['id']) ? $userData['password'] : Hash::make($userData['password']);
               

                $parentUser = User::on('mysql')->create([
                    'company_id' => $company->id,
                    'name' => $userData['name'],
                    'email' => $userData['email'],
                    'password' => $password,
                    'role' => 'super_admin',
                    'is_active' => true
                ]);

            } catch (Exception $e) {
                \Log::error('Step 3 failed: ' . $e->getMessage());
                throw $e;
            }

            return [
                'company' => $company,
                'user' => $parentUser,
                'userData' => $userData
            ];
        });

        // Step 2: Setup tenant database OUTSIDE transaction (after company is created)
        try {
            $employee = $this->setupTenantDatabaseSeparately($result['company'], $result['userData'], $employeeData, $action_type);

        } catch (Exception $e) {
            \Log::error('Step 2 failed OUTSIDE transaction: ' . $e->getMessage());

            // Cleanup everything if tenant setup fails
            $this->databaseService->dropDatabase($databaseName);
            $this->subdomainService->removeSubdomain($identifier);

            // Cleanup master DB records
            if (isset($result['user'])) {
                User::on('mysql')->where('id', $result['user']->id)->delete();
            }
            if (isset($result['company'])) {
                CompanyDatabase::on('mysql')->where('company_id', $result['company']->id)->delete();
                Company::on('mysql')->where('id', $result['company']->id)->delete();
            }
            throw $e;
        }

        // Generate the appropriate company URL
        $companyUrl = $this->generateCompanyUrl($identifier);

        // ALL STEPS COMPLETE
        return [
            'success' => true,
            'company' => $result['company'],
            'user' => $result['user'],
            'environment' => $this->isProduction ? 'production' : 'local',
            'company_url' => $companyUrl,
            "employee" => $employee
        ];
    }
    /**
 * ✅ Create company record only (without tenant setup)
 */
/**
 * ✅ Create company record with tenant database setup
 */
public function createCompanyOnly(array $companyData): array
{
    // Generate unique identifiers first
    $slug = Str::slug($companyData['name']);
    $identifier = $this->generateUniqueSubdomain($companyData['identifier'] ?? $slug);
    $databaseName = $this->generateDatabaseName($slug);

    // Step 1: Create tenant database OUTSIDE transaction first
    try {
        $dbCredentials = $this->databaseService->createTenantDatabase($databaseName);
    } catch (Exception $e) {
        \Log::error('Database creation failed in createCompanyOnly: ' . $e->getMessage());
        throw $e;
    }

    // Step 2: Setup subdomain OUTSIDE transaction (if using subdomains)
    if ($this->useSubdomainForTenant) {
        try {
            $subdomainResult = $this->subdomainService->createSubdomain($identifier);
        } catch (Exception $e) {
            \Log::error('Subdomain creation failed in createCompanyOnly: ' . $e->getMessage());
            // Cleanup database if subdomain creation fails
            $this->databaseService->dropDatabase($databaseName);
            throw $e;
        }
    }

    // Now do the main transaction for database records
    try {
        $result = DB::connection('mysql')->transaction(function () use ($companyData, $slug, $identifier, $databaseName, $dbCredentials) {

            // Use the actual database name returned from service
            $actualDatabaseName = $dbCredentials['database'] ?? $databaseName;

            // Step 1: Create company record
            $company = Company::on('mysql')->create([
                'name' => $companyData['name'],
                'slug' => $slug,
                'identifier' => $identifier,
                'database_name' => $actualDatabaseName, // Use the actual database name
                'email' => $companyData['email'],
                'phone' => $companyData['phone'] ?? null,
                'address' => $companyData['address'] ?? null,
                'status' => $companyData['status'] ?? 'active',
                "country_code" => $companyData['country_code'] ?? null,
                'reseller_id' => $companyData['reseller_id'] ?? null,
                'is_reseller' => $companyData['is_reseller'] ?? 0, // Add this line with default value
                "crm_type" => $companyData['crm_type'] ?? null,
                "timezone_id" => $companyData['timezone_id'] ?? null,
                'contact_person' => $companyData['contact_person'] ?? $companyData['name'],
                 'logo' => $companyData['logo'] ?? null,
                 'favicon' => $companyData['favicon'] ?? null,

            ]);

            // ✅ Step 2: Create employee record in MASTER database
            $employee = $this->createEmployeeForCompanyInMaster($company, $companyData);

            // Step 3: Store database credentials
            CompanyDatabase::on('mysql')->create([
                'company_id' => $company->id,
                'database_name' => $actualDatabaseName,
                'host' => $dbCredentials['host'],
                'username' => $dbCredentials['username'],
                'password' => encrypt($dbCredentials['password']),
                'port' => $dbCredentials['port']
            ]);

            // Step 4: Register with external services if in production
            $envValue = config('app.env', 'production');
            
            if ($envValue === 'production') {
                // Register with Gotincite
                $gotincite = $this->registerOnGotincite($company);
                if ($gotincite) {
                    $company->update([
                        'gotincite_company_id' => $gotincite['company_id'],
                        'gotincite_apikey' => $gotincite['apikey'],
                        'gotincite_email' => $companyData['email'],
                        'gotincite_username' => $gotincite['identifier'],
                    ]);
                }

                // Register with Ninja Support
                $ninjaSupport = $this->registerOnNinjaSupport($company);
                if ($ninjaSupport) {
                    $company->update([
                        'ninja_support_company_id' => $ninjaSupport['company_id'],
                        'ninja_support_apikey' => $ninjaSupport['apikey'],
                        'ninja_support_name' => $companyData['name'],
                        'ninja_support_email' => $companyData['email'],
                    ]);
                }


           
                        
               
            }

            return [
                'company' => $company,
                'employee' => $employee, // ✅ Return employee data
                'external_services' => [
                    'gotincite' => !empty($gotincite),
                    'ninja_support' => !empty($ninjaSupport)
                ]
            ];
        });

        // Step 5: Setup tenant database schema OUTSIDE transaction
        try {
            $this->setupTenantDatabaseForCompanyOnly($result['company'],$companyData);
        } catch (Exception $e) {
            \Log::error('Tenant database setup failed in createCompanyOnly: ' . $e->getMessage());

            // Cleanup everything if tenant setup fails
            $this->databaseService->dropDatabase($databaseName);
            if ($this->useSubdomainForTenant) {
                $this->subdomainService->removeSubdomain($identifier);
            }

            // Cleanup master DB records
            if (isset($result['company'])) {
                // ✅ Also delete the employee record
                \DB::table('employees')->where('company_id', $result['company']->id)->delete();
                CompanyDatabase::on('mysql')->where('company_id', $result['company']->id)->delete();
                Company::on('mysql')->where('id', $result['company']->id)->delete();
            }
            throw $e;
        }

        // Generate company URL
        $companyUrl = $this->generateCompanyUrl($identifier);

        return [
            'success' => true,
            'company' => $result['company'],
            'employee' => $result['employee'], // ✅ Include employee in response
            'company_url' => $companyUrl,
            'external_services' => $result['external_services'],
            'environment' => $this->isProduction ? 'production' : 'local'
        ];

    } catch (Exception $e) {
        \Log::error('Company creation failed: ' . $e->getMessage(), [
            'company_data' => $companyData
        ]);
        
        // Cleanup any created resources
        $this->handleFailureCleanup($databaseName, $identifier);
        
        throw new Exception('Failed to create company: ' . $e->getMessage());
    }
}

/**
 * Create employee record in MASTER database for company creation
 */
/**
 * Create employee record in MASTER database for company creation
 */
protected function createEmployeeForCompanyInMaster(Company $company, array $companyData)
{
    try {
        // Generate default password
        $defaultPassword = Hash::make('Welcome123!');
        
        // Generate employee ID
        $lastEmployee = DB::connection('mysql')->table('employees')->orderBy('id', 'desc')->first();
        $nextId = $lastEmployee ? $lastEmployee->id + 1 : 1;
        $employeeId = 'EMP' . str_pad($nextId, 4, '0', STR_PAD_LEFT);

        // Get default role (Super Admin)
        $defaultRoleId = $this->getDefaultMasterRoleId();

        // Use email as username (remove @ and everything after)
        $username = strtolower(explode('@', $companyData['email'])[0]);
        $username = preg_replace('/[^a-z0-9._]/', '', $username);

           // Employee data - include all required fields
       $resellerId = $companyData['reseller_id'] ?? null;

        $employeeData = [
            'company_id' => $company->id,
             'reseller_id' =>$resellerId,
            'tenant_employee_id' => 0, // Will be updated when tenant employee is created
            'employee_id' => $employeeId,
            'username' => $username,
            'first_name' => $companyData['contact_person'] ?? $companyData['name'],
            'last_name' => '',
            'work_email' => $companyData['email'],
            'personal_email' => $companyData['email'],
            'mobile_no' => $companyData['phone'] ?? null,
            'work_phone_no' => $companyData['phone'] ?? null,
            'password' =>  Hash::make($companyData['password']),
            'role_id' => $defaultRoleId,
            'job_title' => 'Administrator',
            'is_active' => true,
            'record_status' => 1,
            'created_at' => now(),
            'updated_at' => now(),
            'created_ip' => request()->ip(),
            'updated_ip' => request()->ip(),
            // Add any other required fields for your employees table
            'country_id' => $companyData['country_id'] ?? null,
            'state_id' => $companyData['state_id'] ?? null,
            'city_id' => $companyData['city_id'] ?? null,
            'address' => $companyData['address'] ?? null,
        ];

        // Insert into master database employees table and get the ID
        $masterEmployeeId = DB::connection('mysql')->table('employees')->insertGetId($employeeData);
        
        // Get the created employee
        $employee = DB::connection('mysql')->table('employees')->where('id', $masterEmployeeId)->first();



        Log::info('Employee created in master database during company creation', [
            'company_id' => $company->id,
            'work_email' => $companyData['email'],
            'employee_code' => $employeeId,
            'username' => $username
        ]);

        return $employee; // ✅ Return the employee object
        
    } catch (Exception $e) {
        Log::error('Failed to create employee in master database during company creation', [
            'company_id' => $company->id,
            'company_name' => $company->name,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);
        throw $e;
    }
}

/**
 * Setup tenant database for company-only creation (without users/employees)
 */
/**
 * Setup tenant database for company-only creation (without users/employees)
 */
/**
 * Setup tenant database for company-only creation (without users/employees)
 */
protected function setupTenantDatabaseForCompanyOnly(Company $company, $companyData): void
{
    // Setup tenant database connection
    $this->configureTenantConnection($company);

    try {
        // Run tenant migrations
        $this->runTenantMigrations($company->database_name);

        // Seed default roles and settings
        $this->seedTenantDefaultsWithConnection();

        // Create a fresh connection for tenant operations
        $tenantConnection = $this->createFreshTenantConnection($company);

        // Use the fresh connection for company data setup
        $tenantConnection->transaction(function () use ($company, $tenantConnection,$companyData) {

            // Create company data in tenant database
            $tenantConnection->table('companies')->insert([
                'id' => Str::uuid(),
                'company_id' => $company->id,
                "name" => $company->name,
                "email" => $company->email,
                "phone" => $company->phone,
                "address" => $company->address,
                "logo"  => $company->getRawOriginal('logo'), // Use raw database value                "country_code" => $company->country_code,
                 "favicon"  => $company->getRawOriginal('favicon'), 
                'created_at' => now(),
                'updated_at' => now(),
                "gotincite_company_id" => $company->gotincite_company_id,
                "gotincite_apikey" => $company->gotincite_apikey,
                "ninja_support_company_id" => $company->ninja_support_company_id,
                "ninja_support_apikey" => $company->ninja_support_apikey,
                "ninja_support_name" => $company->ninja_support_name,
                "ninja_support_email" => $company->ninja_support_email,
                "gotincite_username" => $company->gotincite_username,
                "gotincite_email" => $company->gotincite_email,
                "crm_type" => $company->crm_type,
                "timezone_id" => $company->timezone_id ?? null
            ]);

            // ✅ Get the employee data from master database and create in tenant database
            $masterEmployee = DB::connection('mysql')
                ->table('employees')
                ->where('company_id', $company->id)
                ->first();

            if ($masterEmployee) {
                // Get default role for tenant (Super Admin)
                $roleService = app(\App\Services\RoleService::class);
                $role = $roleService->getRoleBySlug(Role::EMPLOYEEE_SUPER_ADMIN);

                // Create employee in tenant database - only include fields that exist in tenant table
                $tenantEmployeeData = [
                    'username' => $masterEmployee->username,
                    'first_name' => $masterEmployee->first_name,
                    'last_name' => $masterEmployee->last_name ?? '',
                    'work_email' => $masterEmployee->work_email,
                    'personal_email' => $masterEmployee->personal_email,
                    'mobile_no' => $masterEmployee->mobile_no,
                    'work_phone_no' => $masterEmployee->work_phone_no,
                    'password' => $masterEmployee->password, // Already hashed
                    'role_id' => $role->id,
                    'employee_id' => $masterEmployee->employee_id,
                    'job_title' => $masterEmployee->job_title ?? 'Administrator',
                    'is_active' => $masterEmployee->is_active ?? true,
                    'record_status' => $masterEmployee->record_status ?? 1,
                    'created_at' => now(),
                    'updated_at' => now(),
                    'created_ip' => $masterEmployee->created_ip ?? request()->ip(),
                    'updated_ip' => $masterEmployee->updated_ip ?? request()->ip(),
                    // Add other fields that exist in your tenant employees table
                    'country_id' => $masterEmployee->country_id ?? null,
                    'state_id' => $masterEmployee->state_id ?? null,
                    'city_id' => $masterEmployee->city_id ?? null,
                    'address' => $masterEmployee->address ?? null,
                    'country_code' => $masterEmployee->country_code ?? null,
                    'language_id' => $masterEmployee->language_id ?? null,
                    'calendar_id' => $masterEmployee->calendar_id ?? null,
                    'timezone_id' => $company->timezone_id ?? null,
                ];

                // Remove any null values that might cause issues
                $tenantEmployeeData = array_filter($tenantEmployeeData, function ($value) {
                    return $value !== null;
                });

                $tenantConnection->table('employees')->insert($tenantEmployeeData);

                // ✅ Update the master employee record with the tenant employee ID
                $tenantEmployeeId = $tenantConnection->getPdo()->lastInsertId();

                $envValue = config('app.env', 'production');

                if ($envValue == 'production') { 
                    Filesentry::register($tenantEmployeeData['username'], $company->email, $companyData['password'], $company->identifier, 1, empty($companyData['id']));
                }

                
                DB::connection('mysql')
                    ->table('employees')
                    ->where('id', $masterEmployee->id)
                    ->update(['tenant_employee_id' => $tenantEmployeeId]);

                Log::info('Employee created in tenant database during company-only creation', [
                    'company_id' => $company->id,
                    'master_employee_id' => $masterEmployee->id,
                    'tenant_employee_id' => $tenantEmployeeId,
                    'work_email' => $masterEmployee->work_email
                ]);
            }
        });

        // Disconnect the tenant connection
        $tenantConnection->disconnect();

    } catch (Exception $e) {
        \Log::error('Tenant database setup for company-only failed: ' . $e->getMessage(), [
            'environment' => $this->isProduction ? 'production' : 'local',
            'company_id' => $company->id
        ]);
        throw new Exception('Failed to setup tenant database: ' . $e->getMessage());
    }
}
public function setupTenantDatabaseForCompanyUpdate($company): void
{

    // Setup config for tenant DB
    $this->configureTenantConnection($company);


    try {


        $tenantConnection = $this->createFreshTenantConnection($company);
        DB::purge('tenant');
        app('db')->extend('tenant', function () use ($tenantConnection) {
            return $tenantConnection;
        });

        DB::reconnect('tenant');

        $affected = DB::connection('tenant')->table('companies')
            ->where('company_id', $company->id)
            ->update([
                'name'          => $company->name,
                'email'         => $company->email,
                'phone'         => $company->phone,
                'address'       => $company->address,
                'country_code'  => $company->country_code,
                'crm_type'      => $company->crm_type,
                'timezone_id'   => $company->timezone_id,
                'logo'          => $company->getRawOriginal('logo'),
                'favicon'       => $company->getRawOriginal('favicon'),
            ]);


        DB::disconnect('tenant');

       

    } catch (\Exception $e) {

        \Log::error("❌ Tenant company update failed", [
            'tenant'      => $company->database_name,
            'company_id'  => $company->id,
            'error'       => $e->getMessage(),
            'file'        => $e->getFile(),
            'line'        => $e->getLine(),
            'trace'       => $e->getTraceAsString()
        ]);
    }
}



/**
 * ✅ Update existing company
 */
public function updateCompany(Company $company, array $companyData): array
{
    try {
        DB::connection('mysql')->transaction(function () use ($company, $companyData) {
            
            \Log::debug('TenantService update - incoming data', [
                'logo_in_companyData' => $companyData['logo'] ?? 'not set',
                'all_keys' => array_keys($companyData)
            ]);

            $updateData = [
                'name' => $companyData['name'] ?? $company->name,
                'email' => $companyData['email'] ?? $company->email,
                'phone' => $companyData['phone'] ?? $company->phone,
                'address' => $companyData['address'] ?? $company->address,
                'country_code' => $companyData['country_code'] ?? $company->country_code,
                'crm_type' => $companyData['crm_type'] ?? $company->crm_type,
                'timezone_id' => $companyData['timezone_id'] ?? $company->timezone_id,
                'status' => $companyData['status'] ?? $company->status,
                'contact_person' => $companyData['contact_person'] ?? $company->contact_person,
                // CRITICAL FIX: Always include logo if present in companyData
                'logo' => array_key_exists('logo', $companyData) ? $companyData['logo'] : $company->logo,
            ];

            \Log::debug('TenantService update - final update data', [
                'logo_in_update' => $updateData['logo'],
                'update_keys' => array_keys($updateData)
            ]);

            // Update slug and identifier if name changed
            if (isset($companyData['name']) && $companyData['name'] !== $company->name) {
                $updateData['slug'] = Str::slug($companyData['name']);
                $updateData['identifier'] = $this->generateUniqueSubdomain($companyData['identifier'] ?? $updateData['slug']);
            }

            // Perform the actual update
            $affectedRows = $company->update($updateData);
            
            \Log::debug('TenantService update - after save', [
                'affected_rows' => $affectedRows,
                'company_logo_after' => $company->logo,
                'company_logo_raw_after' => $company->getRawOriginal('logo')
            ]);

            // Re-register with external services if critical data changed
            $criticalFields = ['name', 'email', 'identifier'];
            $needsReregistration = false;
            
            foreach ($criticalFields as $field) {
                if (isset($companyData[$field]) && $companyData[$field] !== $company->getOriginal($field)) {
                    $needsReregistration = true;
                    break;
                }
            }

            if ($needsReregistration && config('app.env') === 'production') {
                $this->registerOnGotincite($company);
                $this->registerOnNinjaSupport($company);
            }
        });

        // Refresh the company to get latest data
        $company->refresh();

        return [
            'success' => true,
            'company' => $company,
            'message' => 'Company updated successfully'
        ];

    } catch (Exception $e) {
        \Log::error('Company update failed: ' . $e->getMessage(), [
            'company_id' => $company->id,
            'update_data' => $companyData
        ]);
        
        throw new Exception('Failed to update company: ' . $e->getMessage());
    }
}
    public function generateCompanyUrl(string $identifier): string
    {
        if ($this->useSubdomainForTenant) {
            if ($this->isProduction) {
                $domain = config('app.domain', 'yourdomain.com');
                return "https://{$identifier}.{$domain}";
            } else {
                $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
                return "http://{$identifier}.{$localDomain}";
            }
        } else {
            if ($this->isProduction) {
                $domain = config('app.domain', 'yourdomain.com');
                return "https://{$domain}/{$identifier}";
            } else {
                $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
                return "http://{$localDomain}/{$identifier}";
            }
        }
    }

    /**
     * Create tenant database for an existing company (email verification flow)
     * This is used after email verification to create the workspace
     */
    public function createTenantForExistingCompany(Company $company, array $employeeData): array
    {
        try {
            // Ensure company has database record
            if (!$company->database) {
                // Create database record if it doesn't exist
                $databaseName = $this->generateDatabaseName($company->identifier);
                
                // Create database via cPanel or direct MySQL
                $this->databaseService->createDatabase($databaseName);
                
                // Store database configuration
                $database = CompanyDatabase::create([
                    'company_id' => $company->id,
                    'database_name' => $databaseName,
                    'host' => config('database.connections.mysql.host'),
                    'port' => config('database.connections.mysql.port'),
                    'username' => config('database.connections.mysql.username'),
                    'password' => config('database.connections.mysql.password'),
                ]);
                
                // Update company with database name
                $company->database_name = $databaseName;
                $company->save();
                
                // Reload company with database relationship
                $company->load('database');
            }
            
            // Prepare user data for tenant creation
            $userData = [
                'name' => $employeeData['first_name'],
                'email' => $employeeData['work_email'],
                'password' => $employeeData['password'], // This should be the plain password, will be hashed in setupTenantDatabaseSeparately
            ];
            
            // Setup tenant database and create employee
            $employee = $this->setupTenantDatabaseSeparately($company, $userData, $employeeData, 'update');
            
            Log::info('Tenant created for existing company', [
                'company_id' => $company->id,
                'database_name' => $company->database_name,
                'employee_id' => $employee->id,
            ]);
            
            return [
                'company' => $company->fresh(),
                'employee' => $employee,
            ];
            
        } catch (Exception $e) {
            Log::error('Failed to create tenant for existing company', [
                'company_id' => $company->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            
            throw new Exception('Failed to create workspace: ' . $e->getMessage());
        }
    }

    protected function setupTenantDatabaseSeparately(Company $company, array $userData, array $employeeData, string $action_type = 'create')
    {
        // Setup tenant database connection
        $this->configureTenantConnection($company);

        try {
            // Run tenant migrations first
            $this->runTenantMigrations($company->database_name);

            // Seed default roles and settings using raw queries
            $this->seedTenantDefaultsWithConnection();

            // Create a completely separate connection for tenant operations
            $tenantConnection = $this->createFreshTenantConnection($company);

            // Use the fresh connection for all tenant operations
            $employee = $tenantConnection->transaction(function () use ($userData, $tenantConnection, $company, $employeeData, $action_type) {

                //Create company data in data
                DB::connection('tenant')->table('companies')->insert([
                    'id' => Str::uuid(),
                    'company_id' => $company->id,
                    "name" => $company->name,
                    "email" => $company->email,
                    "phone" => $company->phone,
                    "address" => $company->address,
                    "logo"  => $company->getRawOriginal('logo'), // Use raw database value                    "country_code" => $company->country_code,
                    'created_at' => now(),
                    'updated_at' => now(),
                    "gotincite_company_id" => $company->gotincite_company_id,
                    "gotincite_apikey" => $company->gotincite_apikey,
                    "ninja_support_company_id" => $company->ninja_support_company_id,
                    "ninja_support_apikey" => $company->ninja_support_apikey,
                    "ninja_support_name" => $company->ninja_support_name,
                    "ninja_support_email" => $company->ninja_support_email,
                    "gotincite_username" => $company->gotincite_username,
                    "gotincite_email" => $company->gotincite_email,
                    "crm_type" => $company->crm_type,
                    "category_id" => $company->category_id ?? null,
                    "timezone_id" => $company->timezone_id ?? null
                ]);

                $roleService = app(\App\Services\RoleService::class);
                $role = $roleService->getRoleBySlug(Role::EMPLOYEEE_SUPER_ADMIN);

                // Create super admin in tenant database using the specific connection
                $tenantConnection->table('users')->insert([
                    'name' => $userData['name'],
                    'email' => $userData['email'],
                    'password' => ($action_type === 'create') ? Hash::make($userData['password']) : $userData['password'],
                    'role_id' => $role->id,
                    'is_active' => true,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                $envValue = config('app.env', 'production');

                if ($envValue == 'production') { 
                    Filesentry::register($employeeData['username'], $company->email, request()->password, $company->identifier);
                }

                $lastEmployee = Employee::orderBy('id', 'desc')->first();
                $nextId = $lastEmployee ? $lastEmployee->id + 1 : 1;
                $employeeData['employee_id'] = 'EMP' . str_pad($nextId, 4, '0', STR_PAD_LEFT);
                
                $employeeData['role_id'] = $role->id;

                $tenantEmployee = Employee::create($employeeData);
                
                // Also create employee in master database
                $this->createEmployeeInMaster($tenantEmployee, $company);
                
                $this->createDefaultCalendarForEmployee($tenantEmployee, $company);

                return $tenantEmployee;
            });

            

            // Disconnect the tenant connection immediately
            $tenantConnection->disconnect();

            return $employee;

        } catch (Exception $e) {
            \Log::error('Tenant database setup failed: ' . $e->getMessage(), [
                'environment' => $this->isProduction ? 'production' : 'local',
                'company_id' => $company->id
            ]);
            throw new Exception('Failed to setup tenant database: ' . $e->getMessage());
        }
    }

    /**
     * Create a default personal calendar for a given employee.
     */
    protected function createDefaultCalendarForEmployee(Employee $employee, Company $company): void
    {
        try {
            $firstName = strtolower(trim($employee->first_name ?? ''));
            $lastName  = strtolower(trim($employee->last_name ?? ''));
            $fullNameSlug = $lastName ? "{$firstName}-{$lastName}" : $firstName;
            $identifier = $company->identifier ?? 'company';
            $customUrl = generateUniqueCalendarUrl($identifier, $fullNameSlug);
            $calendarData = [
                'name' => trim(ucfirst(strtolower($employee->first_name ?? '')) . ' ' . ucfirst(strtolower($employee->last_name ?? ''))),
                'description' => "This is {$employee->first_name} {$employee->last_name} default calendar",
                'team_member_id' => $employee->id,
                'custom_url' => $customUrl,
                'timezone_id' => $employee->timezone_id ?? 5,
                'meeting_duration' => '00:30:00',
                'slot_interval' => '00:30:00',
                'is_employee_default_calendar' => true,
                'weekly_availability' => json_encode([
                    'Mon' => [['start_time' => '10:00', 'end_time' => '20:00']],
                    'Tue' => [['start_time' => '10:00', 'end_time' => '20:00']],
                    'Wed' => [['start_time' => '10:00', 'end_time' => '20:00']],
                    'Thu' => [['start_time' => '10:00', 'end_time' => '20:00']],
                    'Fri' => [['start_time' => '10:00', 'end_time' => '20:00']],
                ]),
                'type' => 'personal',
                'created_at' => now(),
                'updated_at' => now()
            ];

            // Use tenant connection to insert calendar
            Calendar::create($calendarData);

        } catch (\Exception $e) {
            \Log::error('Failed to create default calendar', [
                'employee_id' => $employee->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    protected function createFreshTenantConnection(Company $company)
    {
        $database = $company->database;
        $config = $database->getConnectionConfig();

        // Create a new PDO connection directly
        $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['database']}";

        try {
            $pdo = new \PDO($dsn, $config['username'], $config['password'], [
                \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
                \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
                \PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci"
            ]);
        } catch (\PDOException $e) {
            \Log::error('Failed to create tenant PDO connection: ' . $e->getMessage(), [
                'environment' => $this->isProduction ? 'production' : 'local',
                'database' => $config['database']
            ]);
            throw new Exception('Database connection failed: ' . $e->getMessage());
        }

        // Create a connection instance
        $connection = new \Illuminate\Database\MySqlConnection($pdo, $config['database'], $config['prefix'] ?? '');

        return $connection;
    }

    protected function configureTenantConnection(Company $company): void
    {
        $database = $company->database;

        if (!$database) {
            throw new Exception('Company database configuration not found');
        }

        $config = $database->getConnectionConfig();

        // Set the tenant connection configuration
        Config::set('database.connections.tenant', $config);
    }

    public function switchToTenantDatabase(Company $company): void
    {
        $database = $company->database;
        $config = $database->getConnectionConfig();

        Config::set('database.connections.tenant', $config);
        DB::setDefaultConnection('tenant');
    }

    protected function runTenantMigrations(string $databaseName): void
    {
        try {
            // Optimization: Clone from template if available
            // Default template name
           /* 
            $templateDatabase = 'archescrm_template_master';

            \Log::info("Optimizing tenant creation starting for: {$databaseName}. Template candidate: {$templateDatabase}");

            // In production/cPanel, databases are prefixed with username
            if ($this->isProduction) {
                 $cpanelUser = config('cpanel.username');
                 if ($cpanelUser && !str_starts_with($templateDatabase, $cpanelUser . '_')) {
                     $templateDatabase = $cpanelUser . '_' . $templateDatabase;
                 }
            }
            */

            $clonedSuccessfully = false; // DISABLED CLONING - User Request
            
            /*
            try {
                // Check if template database exists
                $databases = DB::select("SHOW DATABASES LIKE '{$templateDatabase}'");
                if (count($databases) > 0) {
                     \Log::info("Template found. Attempting clone from '{$templateDatabase}' to '{$databaseName}'");
                     $this->databaseService->cloneDatabase($templateDatabase, $databaseName);
                     $clonedSuccessfully = true;
                     \Log::info("Cloning successful. Skipping migrations for: {$databaseName}");
                } else {
                    \Log::info("Template database '{$templateDatabase}' NOT found. Skipping clone attempt.");
                }
            } catch (Exception $e) {
                // Log failure but continue to migration
                \Log::error("Database cloning failed (falling back to migration): " . $e->getMessage());
            }
            */

            // Store original config
            $originalDatabase = Config::get('database.connections.tenant.database');

            // Set the tenant database
            Config::set('database.connections.tenant.database', $databaseName);

            // Clear connection cache
            DB::purge('tenant');

            // Test connection
            try {
                DB::connection('tenant')->getPdo();
                \Log::info("Connected to tenant database: {$databaseName}");
            } catch (Exception $e) {
                throw new Exception("Cannot connect to tenant database '{$databaseName}': " . $e->getMessage());
            }

            // Run migrations ONLY if cloning failed or wasn't attempted
            if (!$clonedSuccessfully) {
                \Log::info("Running standard migrations for: {$databaseName}");
                $exitCode = Artisan::call('migrate', [
                    '--database' => 'tenant',
                    '--path' => 'database/migrations/tenant',
                    '--force' => true
                ]);

                if ($exitCode !== 0) {
                    $output = Artisan::output();
                    throw new Exception('Migration failed: ' . $output);
                }
            }


        } catch (Exception $e) {
            throw new Exception('Failed to run tenant migrations: ' . $e->getMessage());
        }
    }

    protected function seedTenantDefaultsWithConnection(): void
    {
        try {
            // Run the tenant seeder using Artisan and specify the database connection
            $exitCode = \Artisan::call('db:seed', [
                '--database' => 'tenant', // e.g. 'tenant'
                '--class' => 'Database\\Seeders\\Tenant\\DatabaseSeeder',
                '--force' => true
            ]);

            if ($exitCode !== 0) {
                throw new \Exception('Seeding failed with exit code: ' . $exitCode);
            }


        } catch (\Exception $e) {
            throw new \Exception('Failed to seed tenant defaults: ' . $e->getMessage());
        }
    }

    protected function handleFailureCleanup(?string $databaseName, ?string $subdomain): void
    {
        try {
            if ($databaseName) {
                $this->databaseService->dropDatabase($databaseName);

            }
            if ($subdomain) {
                $this->subdomainService->removeSubdomain($subdomain);

            }
        } catch (Exception $e) {
            \Log::error('Cleanup failed: ' . $e->getMessage());
            // Don't throw here as we don't want to mask the original error
        }
    }

    protected function generateUniqueSubdomain(string $slug): string
    {
        $identifier = $slug;
        $counter = 1;

        while (Company::where('identifier', $identifier)->exists()) {
            $identifier = $slug . '-' . $counter;
            $counter++;
        }

        return $identifier;
    }

    // protected function generateDatabaseName(string $identifier): string
    // {
    //     if ($this->isProduction) {
    //         // For production, use shorter names due to cPanel limits
    //         // The prefix will be added automatically by cPanel
    //         $cleanName = str_replace('-', '_', $identifier);
    //         return 'tenant_' . $cleanName;
    //     } else {
    //         // For local, use the original naming
    //         return 'archescrm_tenent_' . str_replace('-', '_', $identifier);
    //     }
    // }
    protected function generateDatabaseName(string $identifier): string
    {
        // MySQL max database name length is 64 bytes — reserve space for prefix and optional suffix
        $maxLength = 64;

        // Keep existing prefixes for backwards compatibility
        $prefix = $this->isProduction ? 'tenant_' : 'archescrm_tenent_';

        // Normalize identifier: lowercase, replace dashes with underscores, remove invalid chars and collapse underscores
        $clean = strtolower($identifier);
        $clean = str_replace('-', '_', $clean);
        $clean = preg_replace('/[^a-z0-9_]/', '_', $clean);
        $clean = preg_replace('/_+/', '_', $clean);
        $clean = trim($clean, '_');

        if (empty($clean)) {
            $clean = 'db';
        }

        // Calculate available length for the cleaned identifier portion
        $available = $maxLength - strlen($prefix);
        if ($available < 8) {
            // Fallback: ensure we always have some room for a sensible name
            $available = 8;
        }

        // Truncate to available length
        $base = substr($clean, 0, $available);

        $candidate = $prefix . $base;

        // Ensure uniqueness in master DB (add numeric suffix if needed) while keeping within max length
        $counter = 1;
        while (\App\Models\CompanyDatabase::where('database_name', $candidate)->exists()) {
            $suffix = '_' . $counter;
            $trimmedBase = substr($base, 0, $available - strlen($suffix));
            $candidate = $prefix . $trimmedBase . $suffix;
            $counter++;
            // safety: prevent infinite loop (very unlikely)
            if ($counter > 1000) {
                break;
            }
        }

        return $candidate;
    }

    /**
     * Get environment information for debugging
     */
    public function getEnvironmentInfo(): array
    {
        return [
            'tenant_service_environment' => $this->isProduction ? 'production' : 'local',
            'database_service_info' => $this->databaseService->getEnvironmentInfo(),
            'subdomain_service_info' => $this->subdomainService->getEnvironmentInfo(),
            'app_env' => config('app.env'),
            'cpanel_configured' => !empty(config('cpanel.url')),
            'is_shared_hosting' => $this->isSharedHosting()
        ];
    }

    /**
     * Test the tenant creation process without actually creating
     */
    public function testTenantCreation(array $companyData): array
    {
        $slug = Str::slug($companyData['name']);
        $subdomain = $this->generateUniqueSubdomain($companyData['identifier'] ?? $slug);
        $databaseName = $this->generateDatabaseName($slug);

        return [
            'environment' => $this->isProduction ? 'production' : 'local',
            'generated_slug' => $slug,
            'generated_subdomain' => $subdomain,
            'generated_database_name' => $databaseName,
            'predicted_subdomain_url' => $this->generateCompanyUrl($subdomain),
            'environment_info' => $this->getEnvironmentInfo(),
            'can_create_database' => $this->testDatabaseCreation(),
            'can_create_subdomain' => $this->testSubdomainCreation()
        ];
    }

    protected function testDatabaseCreation(): bool
    {
        try {
            // Test if we can list databases (basic connectivity test)
            $databases = $this->databaseService->listDatabases();
            return is_array($databases);
        } catch (Exception $e) {
            \Log::error('Database creation test failed: ' . $e->getMessage());
            return false;
        }
    }

    protected function testSubdomainCreation(): bool
    {
        try {
            // Test if we can list subdomains (basic connectivity test)
            $subdomains = $this->subdomainService->listSubdomains();
            return is_array($subdomains);
        } catch (Exception $e) {
            \Log::error('Subdomain creation test failed: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Get tenant by identifier
     */
    public function getTenantByIdentifier(string $identifier): ?Company
    {
        return Company::with('database')->where('identifier', $identifier)->first();
    }

    /**
     * Delete a tenant and cleanup all resources
     */
    public function deleteTenant(Company $company): bool
    {
        try {
            DB::beginTransaction();

            // Delete company users
            User::where('company_id', $company->id)->delete();

            // Store references for cleanup
            $databaseName = $company->database_name;
            $identifier = $company->identifier;

            // Delete company database record
            if ($company->database) {
                $company->database->delete();
            }

            // Delete company
            $company->delete();

            DB::commit();

            // Cleanup external resources
            $this->handleFailureCleanup($databaseName, $identifier);

            return true;

        } catch (Exception $e) {
            DB::rollBack();
            \Log::error('Failed to delete tenant: ' . $e->getMessage(), [
                'company_id' => $company->id
            ]);
            return false;
        }
    }
    //Master Employees Methods start
    /**
     * Create employee record in master database
     */
    protected function createEmployeeInMaster($tenantEmployee, Company $company): void
    {
        try {
            // Switch back to master database connection temporarily
            $originalConnection = DB::getDefaultConnection();
            
            // Prepare employee data for master database
            $masterEmployeeData = [
                'company_id' => $company->id,
                'tenant_employee_id' => $tenantEmployee->id,
                'username' => $tenantEmployee->username,
                'password' => $tenantEmployee->password, // Already hashed from tenant
                'first_name' => $tenantEmployee->first_name,
                'last_name' => $tenantEmployee->last_name,
                'work_email' => $tenantEmployee->work_email,
                'personal_email' => $tenantEmployee->personal_email,
                'mobile_no' => $tenantEmployee->mobile_no,
                'work_phone_no' => $tenantEmployee->work_phone_no,
                'country_id' => $tenantEmployee->country_id,
                'state_id' => $tenantEmployee->state_id,
                'city_id' => $tenantEmployee->city_id,
                'address' => $tenantEmployee->address,
                'employee_id' => $tenantEmployee->employee_id,
                'profile_picture' => $tenantEmployee->profile_picture,
                'date_of_birth' => $tenantEmployee->date_of_birth,
                'job_title' => $tenantEmployee->job_title,
                'role_id' => $this->mapTenantRoleToMaster($tenantEmployee->role_id),
                'salary_type' => $tenantEmployee->salary_type,
                'current_pay' => $tenantEmployee->current_pay,
                'salary_effective_date' => $tenantEmployee->salary_effective_date,
                'emergency_first_name' => $tenantEmployee->emergency_first_name,
                'emergency_last_name' => $tenantEmployee->emergency_last_name,
                'emergency_relationship' => $tenantEmployee->emergency_relationship,
                'emergency_email' => $tenantEmployee->emergency_email,
                'emergency_mobile_no' => $tenantEmployee->emergency_mobile_no,
                'is_active' => $tenantEmployee->is_active ?? true,
                'created_at' => $tenantEmployee->created_at,
                'updated_at' => $tenantEmployee->updated_at,
                'deleted_at' => $tenantEmployee->deleted_at,
                'record_status' => $tenantEmployee->record_status ?? 1,
                'created_by' => $tenantEmployee->created_by,
                'created_ip' => $tenantEmployee->created_ip ?? request()->ip(),
                'updated_by' => $tenantEmployee->updated_by,
                'updated_ip' => $tenantEmployee->updated_ip ?? request()->ip(),
                'deleted_by' => $tenantEmployee->deleted_by,
                'deleted_ip' => $tenantEmployee->deleted_ip,
            ];

            // Insert into master database employees table
            DB::connection('mysql')->table('employees')->insert($masterEmployeeData);

            Log::info('Employee created in master database during registration', [
                'company_id' => $company->id,
                'tenant_employee_id' => $tenantEmployee->id,
                'work_email' => $tenantEmployee->work_email,
                'employee_id' => $tenantEmployee->employee_id
            ]);

        } catch (Exception $e) {
            Log::error('Failed to create employee in master database during registration', [
                'company_id' => $company->id,
                'tenant_employee_id' => $tenantEmployee->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            // Don't throw exception here to avoid breaking the registration process
            // The tenant employee was created successfully, master DB sync can be done later
        }
    }

    /**
     * Map tenant role ID to master role ID
     */
    protected function mapTenantRoleToMaster($tenantRoleId): ?int
    {
        if (empty($tenantRoleId)) {
            return $this->getDefaultMasterRoleId();
        }

        try {
            // Get tenant role details
            $tenantRole = DB::connection('tenant')->table('roles')->where('id', $tenantRoleId)->first();
            
            if (!$tenantRole) {
                return $this->getDefaultMasterRoleId();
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

            // Create new role in master database if it doesn't exist
            return $this->createRoleInMaster($tenantRole);

        } catch (Exception $e) {
            Log::error('Error mapping tenant role to master role', [
                'tenant_role_id' => $tenantRoleId,
                'error' => $e->getMessage()
            ]);
            
            return $this->getDefaultMasterRoleId();
        }
    }

    /**
     * Create role in master database from tenant role
     */
    protected function createRoleInMaster($tenantRole): int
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

            Log::info('Created new role in master during registration', [
                'role_name' => $tenantRole->name,
                'role_id' => $roleId
            ]);

            return $roleId;

        } catch (Exception $e) {
            Log::error('Error creating role in master database during registration', [
                'tenant_role' => $tenantRole,
                'error' => $e->getMessage()
            ]);

            // Return default role if creation fails
            return $this->getDefaultMasterRoleId();
        }
    }

    /**
     * Get default role ID for master database
     */
    protected function getDefaultMasterRoleId(): int
    {
        try {
            $defaultRole = DB::connection('mysql')
                ->table('roles')
                ->where('slug', 'super_admin')
                ->orWhere('name', 'Super Admin')
                ->first();

            return $defaultRole ? $defaultRole->id : 7; // Fallback to Super Admin ID
            
        } catch (Exception $e) {
            Log::error('Error getting default master role ID', [
                'error' => $e->getMessage()
            ]);
            
            return 7; // Hard-coded fallback to Super Admin ID
        }
    }

    /**
     * Reset to master database connection
     */
    public function resetToMasterDatabase(): void
    {
        DB::setDefaultConnection('mysql');
        DB::purge('tenant');
    }
    // Master Employees Methods end

    public function getSurveyUrl($company,$employee){
      
        if (!$company || !$employee) {
           return "";
        }

        $email = $company->gotincite_email ?? $employee->work_email;
        $username = $company->gotincite_username ?? $employee->username;

        // Build dynamic URL
        $url = "https://gotincite.com/demo_survey/admin/index.php?method=single_signin"
             . "&access_key={$company->gotincite_apikey}"
             . "&email={$email}"
             . "&user_name={$username}";

        return $url;
    
    }
    public function getTicketsUrl($company){
        if (!$company) {
            return "";
        }

        // Build dynamic URL
        $url = "https://ninjasupport.net/login/single_signin?"
             . "&access_key={$company->ninja_support_apikey}"
             . "&email={$company->ninja_support_email}"
             . "&user_name={$company->ninja_support_name}";

        return $url;
    }

    /**
     * Execute a callback on the company's tenant database
     */
    public function executeOnTenantDatabase(Company $company, callable $callback)
    {
        // Configure the tenant connection
        $this->configureTenantConnection($company);

        // Purge any existing tenant connection to ensure we use the new config
        DB::purge('tenant');

        try {
            return $callback();
        } finally {
            // Optional: cleanup or purge again if needed
            // DB::purge('tenant');
        }
    }
    

}
