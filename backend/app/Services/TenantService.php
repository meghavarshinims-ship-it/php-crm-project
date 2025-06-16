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

    public function __construct(DatabaseService $databaseService, SubdomainService $subdomainService)
    {
        $this->databaseService = $databaseService;
        $this->subdomainService = $subdomainService;
    }

    public function createCompanyWithTenant(array $companyData, array $userData): array
    {
        // Generate unique identifiers first
        $slug = Str::slug($companyData['name']);
        $subdomain = $this->generateUniqueSubdomain($companyData['subdomain']);
        $databaseName = $this->generateDatabaseName($subdomain);

        // Step 2: Create tenant database OUTSIDE transaction first
        try {
            $dbCredentials = $this->databaseService->createTenantDatabase($databaseName);
            \Log::info('Step 2 completed: Tenant database created OUTSIDE transaction');
        } catch (Exception $e) {
            \Log::error('Step 2 failed OUTSIDE transaction: ' . $e->getMessage());
            throw $e;
        }

        // Step 5: Setup subdomain OUTSIDE transaction (like Step 2)
        try {
            $this->subdomainService->createSubdomain($subdomain);
            \Log::info('Step 5 completed: Subdomain created OUTSIDE transaction');
        } catch (Exception $e) {
            \Log::error('Step 5 failed OUTSIDE transaction: ' . $e->getMessage());
            // Cleanup database if subdomain creation fails
            $this->databaseService->dropDatabase($databaseName);
            throw $e;
        }

        // Now do the main transaction for database records
        $result = DB::connection('mysql')->transaction(function () use ($companyData, $userData, $slug, $subdomain, $databaseName, $dbCredentials) {

            // Step 1: Create company
            $company = Company::on('mysql')->create([
                'name' => $companyData['name'],
                'slug' => $slug,
                'subdomain' => $subdomain,
                'database_name' => $databaseName,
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
                    'database_name' => $databaseName,
                    'host' => $dbCredentials['host'],
                    'username' => $dbCredentials['username'],
                    'password' => encrypt($dbCredentials['password']),
                    'port' => $dbCredentials['port']
                ]);
                \Log::info('Step 3 completed: Database credentials stored');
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
            \Log::info('Step 6 completed: Tenant database setup OUTSIDE transaction');
        } catch (Exception $e) {
            \Log::error('Step 6 failed OUTSIDE transaction: ' . $e->getMessage());
            // Cleanup everything if tenant setup fails
            $this->databaseService->dropDatabase($databaseName);
            $this->subdomainService->removeSubdomain($subdomain);
            throw $e;
        }

        // ALL STEPS COMPLETE
        return [
            'success' => true,
            'company' => $result['company'],
            'user' => $result['user'],
            //'subdomain_url' => "http://{$subdomain}." . config('app.domain', 'yourdomain.com')
        ];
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
            \Log::error('Tenant database setup failed: ' . $e->getMessage());
            throw new Exception('Failed to setup tenant database: ' . $e->getMessage());
        }
    }

    protected function createFreshTenantConnection(Company $company)
    {
        $database = $company->database;
        $config = $database->getConnectionConfig();

        // Create a new PDO connection directly
        $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['database']}";
        $pdo = new \PDO($dsn, $config['username'], $config['password'], [
            \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
            \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
        ]);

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
        } catch (Exception $e) {
            throw new Exception('Failed to seed tenant defaults: ' . $e->getMessage());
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
        return 'archescrm_tenent_' . str_replace('-', '_', $subdomain);
    }
}
