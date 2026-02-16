<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Exception;

class DatabaseService
{
    protected string $cpanelUrl;
    protected string $cpanelUser;
    protected string $cpanelPassword;
    protected bool $isProduction;

    public function __construct()
    {
        $this->isProduction = $this->isProductionEnvironment();

        if ($this->isProduction) {
            $this->cpanelUrl = config('cpanel.url');
            $this->cpanelUser = config('cpanel.username');
            $this->cpanelPassword = config('cpanel.password');
        }
    }

    /**
     * Determine if we're in production environment (cPanel)
     */
    protected function isProductionEnvironment(): bool
    {
        // Multiple ways to detect production environment
        return config('app.env') === 'production';
    }

    /**
     * Test if we can execute direct SQL commands (local environment)
     */
    protected function canExecuteDirectSQL(): bool
    {
        try {
            // Try to execute a simple SQL command that would work locally
            DB::select('SELECT 1');
            return true;
        } catch (Exception $e) {
            return false;
        }
    }

    public function createTenantDatabase(string $databaseName): array
    {
        if ($this->isProduction) {
            return $this->createTenantDatabaseProduction($databaseName);
        } else {
            return $this->createTenantDatabaseLocal($databaseName);
        }
    }

    /**
     * Create database locally using direct SQL
     */
    protected function createTenantDatabaseLocal(string $databaseName): array
    {
        try {
            // Create database directly
            DB::statement("CREATE DATABASE IF NOT EXISTS `{$databaseName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

            // Return same credentials as main database for local
            return [
                'host' => config('database.connections.mysql.host'),
                'port' => config('database.connections.mysql.port'),
                'username' => config('database.connections.mysql.username'),
                'password' => config('database.connections.mysql.password'),
                'database' => $databaseName
            ];

        } catch (Exception $e) {
            throw new Exception("Failed to create tenant database locally: " . $e->getMessage());
        }
    }

    /**
     * Create database on production using cPanel API
     */
    protected function createTenantDatabaseProduction(string $databaseName): array
    {
        try {
            // Generate unique database user for production
             $dbUser = $this->generateDatabaseUsername($databaseName);
             $dbPassword = Str::random(16);


            //do not generate new username and password in production, use existing username and password of master database
            $dbUser = config('database.connections.mysql.username');
            $dbPassword = config('database.connections.mysql.password');
            // if($dbUser == 'root'){ //hack to test in local environment
            //     $dbUser = "archesconscrm_master";
            //     $dbPassword = 'ZWroRlXi?ySLW';
            //     //if root user, means testing from local environment
            // }
            $databaseName = $this->cpanelUser . '_' . $databaseName; // Ensure database name has cPanel prefix
            //$dbUser = $this->cpanelUser . '_' . $dbUser; // Ensure user has cPanel prefix


            // Step 1: Create database
            $this->createDatabaseViaCPanel($databaseName);

            // Step 2: Create database user
            //$this->createDatabaseUserViaCPanel($dbUser, $dbPassword);


            // Step 3: Grant privileges to user on database
            $this->grantDatabasePrivileges($databaseName, $dbUser);

            return [
                'host' => config('database.connections.mysql.host'),
                'port' => config('database.connections.mysql.port', 3306),
                'username' => $dbUser,
                'password' => $dbPassword,
                'database' => $databaseName
            ];

        } catch (Exception $e) {
            $this->dropDatabase($databaseName);
            throw new Exception("Failed to create tenant database on production: " . $e->getMessage());
        }
    }

    protected function createDatabaseViaCPanel(string $databaseName): void
    {
        $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
            ->timeout(config('cpanel.timeout', 30))
            ->get($this->cpanelUrl . '/execute/Mysql/create_database', [
                'name' => $databaseName
            ]);

        if (!$response->successful()) {
            throw new Exception("Failed to create database via cPanel: " . $response->body());
        }

        $result = $response->json();
        if (!$result['status']) {
            throw new Exception("cPanel database creation failed: " . ($result['errors'][0] ?? 'Unknown error'));
        }
    }

    protected function createDatabaseUserViaCPanel(string $username, string $password): void
    {
        $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
            ->timeout(config('cpanel.timeout', 30))
            ->get($this->cpanelUrl . '/execute/Mysql/create_user', [
                'name' => $username,
                'password' => $password
            ]);

        if (!$response->successful()) {
            throw new Exception("Failed to create database user via cPanel: " . $response->body());
        }

        $result = $response->json();
        if (!$result['status']) {
            throw new Exception("cPanel user creation failed: " . ($result['errors'][0] ?? 'Unknown error'));
        }
    }

    protected function grantDatabasePrivileges(string $databaseName, string $username): void
    {
        $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
            ->timeout(config('cpanel.timeout', 30))
            ->get($this->cpanelUrl . '/execute/Mysql/set_privileges_on_database', [
                'user' => $username,
                'database' => $databaseName,
                'privileges' => 'ALL PRIVILEGES'
            ]);

        if (!$response->successful()) {
            throw new Exception("Failed to grant database privileges via cPanel: " . $response->body());
        }

        $result = $response->json();
        if (!$result['status']) {
            throw new Exception("cPanel privilege grant failed: " . ($result['errors'][0] ?? 'Unknown error'));
        }
    }

    public function dropDatabase(string $databaseName): void
    {
        if ($this->isProduction) {
            $this->dropDatabaseProduction($databaseName);
        } else {
            $this->dropDatabaseLocal($databaseName);
        }
    }

    /**
     * Drop database locally using direct SQL
     */
    protected function dropDatabaseLocal(string $databaseName): void
    {
        try {
            DB::statement("DROP DATABASE IF EXISTS `{$databaseName}`");
        } catch (Exception $e) {
            logger()->error("Failed to drop database locally {$databaseName}: " . $e->getMessage());
        }
    }

    /**
     * Drop database on production using cPanel API
     */
    protected function dropDatabaseProduction(string $databaseName): void
    {
        try {
            // Remove prefix for API call if it exists
            $cleanDatabaseName = str_replace($this->cpanelUser . '_', '', $databaseName);

            // Delete database
            $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                ->timeout(config('cpanel.timeout', 30))
                ->get($this->cpanelUrl . '/execute/Mysql/delete_database', [
                    'name' => $cleanDatabaseName
                ]);

            if (!$response->successful()) {
                logger()->error("Failed to delete database via cPanel: " . $response->body());
                return;
            }

            // Also try to delete associated user (optional cleanup)
            $this->deleteAssociatedDatabaseUser($cleanDatabaseName);

        } catch (Exception $e) {
            logger()->error("Failed to drop database on production {$databaseName}: " . $e->getMessage());
        }
    }

    protected function deleteAssociatedDatabaseUser(string $databaseName): void
    {
        try {
            $username = $this->generateDatabaseUsername($databaseName);

            Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                ->timeout(config('cpanel.timeout', 30))
                ->get($this->cpanelUrl . '/execute/Mysql/delete_user', [
                    'name' => $username
                ]);
        } catch (Exception $e) {
            logger()->error("Failed to delete database user: " . $e->getMessage());
        }
    }

    protected function generateDatabaseUsername(string $databaseName): string
    {
        if ($this->isProduction) {
            // cPanel usernames are limited in length, so truncate if needed
            $username = str_replace(['archescrm_tenent_', 'tenant_', '-'], ['', '', '_'], $databaseName);
            return substr($username, 0, 7); // Keep it short for cPanel limits
        } else {
            // Local environment can use longer names
            return str_replace('-', '_', $databaseName) . '_user';
        }
    }

    public function testConnection(array $config): bool
    {
        try {
            $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['database']}";
            $pdo = new \PDO($dsn, $config['username'], $config['password']);
            return true;
        } catch (Exception $e) {
            return false;
        }
    }

    public function getEnvironmentInfo(): array
    {
        return [
            'environment' => $this->isProduction ? 'production' : 'local',
            'can_execute_sql' => $this->canExecuteDirectSQL(),
            'cpanel_configured' => !empty($this->cpanelUrl),
            'app_env' => config('app.env')
        ];
    }

    /**
     * List all databases for debugging
     */
    public function listDatabases(): array
    {
        if ($this->isProduction) {
            return $this->listDatabasesProduction();
        } else {
            return $this->listDatabasesLocal();
        }
    }

    protected function listDatabasesLocal(): array
    {
        try {
            $databases = DB::select('SHOW DATABASES');
            return array_map(function($db) {
                return (array) $db;
            }, $databases);
        } catch (Exception $e) {
            logger()->error("Failed to list local databases: " . $e->getMessage());
            return [];
        }
    }

    protected function listDatabasesProduction(): array
    {
        try {
            $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                ->timeout(config('cpanel.timeout', 30))
                ->get($this->cpanelUrl . '/execute/Mysql/list_databases');

            if ($response->successful()) {
                return $response->json()['data'] ?? [];
            }

            return [];
        } catch (Exception $e) {
            logger()->error("Failed to list production databases: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Clone a database (schema and data) from source to target using mysqldump
     */
    public function cloneDatabase(string $sourceName, string $targetName): void
    {
        try {
            $username = config('database.connections.mysql.username');
            $password = config('database.connections.mysql.password');
            $host = config('database.connections.mysql.host');
            $port = config('database.connections.mysql.port');

            // Determine MySQL binary paths based on environment
            if ($this->isProduction) {
                // In production (likely Linux), binaries are usually in PATH
                $mysqldumpPath = 'mysqldump';
                $mysqlPath = 'mysql';
            } else {
                // In local (Windows/Wamp), we need full path
                // Using the specific version found: mysql9.1.0
                $mysqlBinPath = 'c:\\wamp64\\bin\\mysql\\mysql9.1.0\\bin\\'; 
                $mysqldumpPath = $mysqlBinPath . 'mysqldump.exe';
                $mysqlPath = $mysqlBinPath . 'mysql.exe';
            }

            // Construct command with credentials
            // Note: Putting passwords in command line can be insecure in shared process environments, 
            // but is acceptable for this specific local/controlled server context as requested.
            // Using --set-gtid-purged=OFF to avoid GTID issues if binary logs are enabled
            // Using --single-transaction for data consistency
            // Using 2>&1 to capture error output
            
            $command = sprintf(
                '"%s" --user=%s --password=%s --host=%s --port=%s --single-transaction --set-gtid-purged=OFF %s | "%s" --user=%s --password=%s --host=%s --port=%s %s',
                $mysqldumpPath,
                escapeshellarg($username),
                escapeshellarg($password),
                escapeshellarg($host),
                escapeshellarg($port),
                escapeshellarg($sourceName),
                $mysqlPath,
                escapeshellarg($username),
                escapeshellarg($password),
                escapeshellarg($host),
                escapeshellarg($port),
                escapeshellarg($targetName)
            );

            // Execute the command
            $output = [];
            $returnVar = 0;
            exec($command . ' 2>&1', $output, $returnVar);

            if ($returnVar !== 0) {
                throw new Exception("Database cloning failed with code {$returnVar}. Output: " . implode("\n", $output));
            }

        } catch (Exception $e) {
            throw new Exception("Failed to clone database from '{$sourceName}' to '{$targetName}': " . $e->getMessage());
        }
    }
}
