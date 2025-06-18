<?php

namespace App\Services;

use App\Models\Company;
use App\Models\CompanyDatabase;
use App\Models\User;
use App\Models\Tenant\TenantUser;
use Illuminate\Support\Facades\DB;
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

    public function __construct(DatabaseService $databaseService, SubdomainService $subdomainService)
    {
        $this->databaseService = $databaseService;
        $this->subdomainService = $subdomainService;
        $this->isProduction = $this->isProductionEnvironment();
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

    public function createCompanyWithTenant(array $companyData, array $userData): array
    {
        // Generate unique identifiers first
        $slug = Str::slug($companyData['name']);
        $subdomain = $this->generateUniqueSubdomain($companyData['subdomain']);
        $databaseName = $this->generateDatabaseName($slug);

        \Log::info("Creating tenant in " . ($this->isProduction ? 'production' : 'local') . " environment", [
            'slug' => $slug,
            'subdomain' => $subdomain,
            'database_name' => $databaseName
        ]);

        // Step 2: Create tenant database OUTSIDE transaction first
        try {
            $dbCredentials = $this->databaseService->createTenantDatabase($databaseName);
            \Log::info('Step 2 completed: Tenant database created OUTSIDE transaction', [
                'environment' => $this->isProduction ? 'production' : 'local',
                'database' => $dbCredentials['database'] ?? $databaseName
            ]);
        } catch (Exception $e) {
            \Log::error('Step 2 failed OUTSIDE transaction: ' . $e->getMessage());
            throw $e;
        }

        // Step 5: Setup subdomain OUTSIDE transaction
        try {
            $subdomainResult = $this->subdomainService->createSubdomain($subdomain);
            \Log::info('Step 5 completed: Subdomain created OUTSIDE transaction', [
                'environment' => $this->isProduction ? 'production' : 'local',
                'subdomain' => $subdomain,
                'result' => $subdomainResult
            ]);
        } catch (Exception $e) {
            \Log::error('Step 5 failed OUTSIDE transaction: ' . $e->getMessage());
            // Cleanup database if subdomain creation fails
            $this->databaseService->dropDatabase($databaseName);
            throw $e;
        }

        // Now do the main transaction for database records
        $result = DB::connection('mysql')->transaction(function () use ($companyData, $userData, $slug, $subdomain, $databaseName, $dbCredentials) {

            // Step 1: Create company - use the actual database name returned from service
            $actualDatabaseName = $dbCredentials['database'] ?? $databaseName;

            $company = Company::on('mysql')->create([
                'name' => $companyData['name'],
                'slug' => $slug,
                'subdomain' => $subdomain,
                'database_name' => $actualDatabaseName, // Use the full database name with prefix if production
                'email' => $companyData['email'],
                'phone' => $companyData['phone'] ?? null,
                'address' => $companyData['address'] ?? null,
                'status' => 'active'
            ]);

            \Log::info('Step 1 completed: Company created with ID: ' . $company->id);

            // Step 3: Store database credentials
            try {
                CompanyDatabase::on('mysql')->create([
                    'company_id' => $company->id,
                    'database_name' => $actualDatabaseName, // Full name with prefix if production
                    'host' => $dbCredentials['host'],
                    'username' => $dbCredentials['username'], // Full username with prefix if production
                    'password' => encrypt($dbCredentials['password']),
                    'port' => $dbCredentials['port']
                ]);
                \Log::info('Step 3 completed: Database credentials stored', [
                    'environment' => $this->isProduction ? 'production' : 'local',
                    'database_name' => $actualDatabaseName
                ]);
            } catch (Exception $e) {
                \Log::error('Step 3 failed: ' . $e->getMessage());
                throw $e;
            }

            // Step 4: Create parent user
            try {
                $parentUser = User::on('mysql')->create([
                    'company_id' => $company->id,
                    'name' => $userData['name'],
                    'email' => $userData['email'],
                    'password' => Hash::make($userData['password']),
                    'role' => 'super_admin',
                    'is_active' => true
                ]);
                \Log::info('Step 4 completed: Parent user created');
            } catch (Exception $e) {
                \Log::error('Step 4 failed: ' . $e->getMessage());
                throw $e;
            }

            return [
                'company' => $company,
                'user' => $parentUser,
                'userData' => $userData
            ];
        });

        // Step 6: Setup tenant database OUTSIDE transaction (after company is created)
        try {
            $this->setupTenantDatabaseSeparately($result['company'], $result['userData']);
            \Log::info('Step 6 completed: Tenant database setup OUTSIDE transaction', [
                'environment' => $this->isProduction ? 'production' : 'local'
            ]);
        } catch (Exception $e) {
            \Log::error('Step 6 failed OUTSIDE transaction: ' . $e->getMessage());
            // Cleanup everything if tenant setup fails
            $this->databaseService->dropDatabase($databaseName);
            $this->subdomainService->removeSubdomain($subdomain);
            throw $e;
        }

        // Generate the appropriate subdomain URL
        $subdomainUrl = $this->generateSubdomainUrl($subdomain);

        // ALL STEPS COMPLETE
        return [
            'success' => true,
            'company' => $result['company'],
            'user' => $result['user'],
            'environment' => $this->isProduction ? 'production' : 'local',
            'subdomain_url' => $subdomainUrl
        ];
    }

    protected function generateSubdomainUrl(string $subdomain): string
    {
        if ($this->isProduction) {
            $domain = config('app.domain', 'yourdomain.com');
            return "https://{$subdomain}.{$domain}";
        } else {
            $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
            return "http://{$subdomain}.{$localDomain}";
        }
    }

    protected function setupTenantDatabaseSeparately(Company $company, array $userData): void
    {
        // Setup tenant database connection
        $this->configureTenantConnection($company);

        try {
            // Run tenant migrations first
            $this->runTenantMigrations($company->database_name);

            // Create a completely separate connection for tenant operations
            $tenantConnection = $this->createFreshTenantConnection($company);

            // Use the fresh connection for all tenant operations
            $tenantConnection->transaction(function () use ($userData, $tenantConnection) {
                // Create super admin in tenant database using the specific connection
                $tenantConnection->table('users')->insert([
                    'name' => $userData['name'],
                    'email' => $userData['email'],
                    'password' => Hash::make($userData['password']),
                    'role' => 'super_admin',
                    'is_active' => true,
                    'permissions' => json_encode(['*']),
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                // Seed default roles and settings using raw queries
                $this->seedTenantDefaultsWithConnection($tenantConnection);
            });

            // Disconnect the tenant connection immediately
            $tenantConnection->disconnect();

        } catch (Exception $e) {
            \Log::error('Tenant database setup failed: ' . $e->getMessage(), [
                'environment' => $this->isProduction ? 'production' : 'local',
                'company_id' => $company->id
            ]);
            throw new Exception('Failed to setup tenant database: ' . $e->getMessage());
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
            $exitCode = Artisan::call('migrate', [
                '--database' => 'tenant',
                '--path' => 'database/migrations/tenant',
                '--force' => true
            ]);

            if ($exitCode !== 0) {
                $output = Artisan::output();
                throw new Exception('Migration failed: ' . $output);
            }

            \Log::info('Tenant migrations completed successfully', [
                'database' => $databaseName,
                'environment' => $this->isProduction ? 'production' : 'local'
            ]);
        } catch (Exception $e) {
            throw new Exception('Failed to run tenant migrations: ' . $e->getMessage());
        }
    }

    protected function seedTenantDefaultsWithConnection($connection): void
    {
        try {
            // Create default roles using raw queries
            $roles = [
                [
                    'name' => 'Super Administrator',
                    'slug' => 'super_admin',
                    'description' => 'Full system access',
                    'permissions' => json_encode(['*']),
                    'created_at' => now(),
                    'updated_at' => now()
                ],
                [
                    'name' => 'Administrator',
                    'slug' => 'admin',
                    'description' => 'Administrative access',
                    'permissions' => json_encode(['users.manage', 'settings.manage']),
                    'created_at' => now(),
                    'updated_at' => now()
                ],
                [
                    'name' => 'User',
                    'slug' => 'user',
                    'description' => 'Basic user access',
                    'permissions' => json_encode(['profile.manage']),
                    'created_at' => now(),
                    'updated_at' => now()
                ]
            ];

            foreach ($roles as $role) {
                $connection->table('roles')->insert($role);
            }

            // Create default settings
            $settings = [
                ['key' => 'company_name', 'value' => '', 'type' => 'string', 'created_at' => now(), 'updated_at' => now()],
                ['key' => 'timezone', 'value' => 'UTC', 'type' => 'string', 'created_at' => now(), 'updated_at' => now()],
                ['key' => 'email_notifications', 'value' => '1', 'type' => 'boolean', 'created_at' => now(), 'updated_at' => now()],
                ['key' => 'max_users', 'value' => '100', 'type' => 'integer', 'created_at' => now(), 'updated_at' => now()]
            ];

            foreach ($settings as $setting) {
                $connection->table('settings')->insert($setting);
            }

            \Log::info('Tenant defaults seeded successfully', [
                'environment' => $this->isProduction ? 'production' : 'local'
            ]);
        } catch (Exception $e) {
            throw new Exception('Failed to seed tenant defaults: ' . $e->getMessage());
        }
    }

    protected function handleFailureCleanup(?string $databaseName, ?string $subdomain): void
    {
        try {
            if ($databaseName) {
                $this->databaseService->dropDatabase($databaseName);
                \Log::info('Cleanup: Database dropped', ['database' => $databaseName]);
            }
            if ($subdomain) {
                $this->subdomainService->removeSubdomain($subdomain);
                \Log::info('Cleanup: Subdomain removed', ['subdomain' => $subdomain]);
            }
        } catch (Exception $e) {
            \Log::error('Cleanup failed: ' . $e->getMessage());
            // Don't throw here as we don't want to mask the original error
        }
    }

    protected function generateUniqueSubdomain(string $slug): string
    {
        $subdomain = $slug;
        $counter = 1;

        while (Company::where('subdomain', $subdomain)->exists()) {
            $subdomain = $slug . '-' . $counter;
            $counter++;
        }

        return $subdomain;
    }

    protected function generateDatabaseName(string $subdomain): string
    {
        if ($this->isProduction) {
            // For production, use shorter names due to cPanel limits
            // The prefix will be added automatically by cPanel
            $cleanName = str_replace('-', '_', $subdomain);
            return 'tenant_' . $cleanName;
        } else {
            // For local, use the original naming
            return 'archescrm_tenent_' . str_replace('-', '_', $subdomain);
        }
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
        $subdomain = $this->generateUniqueSubdomain($companyData['subdomain'] ?? $slug);
        $databaseName = $this->generateDatabaseName($slug);

        return [
            'environment' => $this->isProduction ? 'production' : 'local',
            'generated_slug' => $slug,
            'generated_subdomain' => $subdomain,
            'generated_database_name' => $databaseName,
            'predicted_subdomain_url' => $this->generateSubdomainUrl($subdomain),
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
     * Get tenant by subdomain
     */
    public function getTenantBySubdomain(string $subdomain): ?Company
    {
        return Company::with('database')->where('subdomain', $subdomain)->first();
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
            $subdomain = $company->subdomain;

            // Delete company database record
            if ($company->database) {
                $company->database->delete();
            }

            // Delete company
            $company->delete();

            DB::commit();

            // Cleanup external resources
            $this->handleFailureCleanup($databaseName, $subdomain);

            \Log::info('Tenant deleted successfully', [
                'company_id' => $company->id,
                'subdomain' => $subdomain,
                'environment' => $this->isProduction ? 'production' : 'local'
            ]);

            return true;

        } catch (Exception $e) {
            DB::rollBack();
            \Log::error('Failed to delete tenant: ' . $e->getMessage(), [
                'company_id' => $company->id
            ]);
            return false;
        }
    }
}
