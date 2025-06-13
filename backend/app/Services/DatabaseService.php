<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Exception;

class DatabaseService
{

//     public function createTenantDatabase(string $databaseName): array
// {
//     // Remove any DB::beginTransaction(), DB::commit(), DB::rollBack()
//     // Just do the actual database creation operations

//     // Example:
//     DB::statement("CREATE DATABASE `{$databaseName}`");

//     // Create user and grant permissions
//     $username = 'tenant_' . Str::random(8);
//     $password = Str::random(16);

//     DB::statement("CREATE USER '{$username}'@'localhost' IDENTIFIED BY '{$password}'");
//     DB::statement("GRANT ALL PRIVILEGES ON `{$databaseName}`.* TO '{$username}'@'localhost'");
//     DB::statement("FLUSH PRIVILEGES");

//     return [
//         'host' => config('database.connections.mysql.host'),
//         'port' => config('database.connections.mysql.port'),
//         'database' => $databaseName,
//         'username' => $username,
//         'password' => $password
//     ];
// }
    public function createTenantDatabase(string $databaseName): array
    {
        try {
            // Create database
            DB::statement("CREATE DATABASE IF NOT EXISTS `{$databaseName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

            // For this example, we'll use the same credentials as the main database
            // In production, you might want to create separate database users
            return [
                'host' => config('database.connections.mysql.host'),
                'port' => config('database.connections.mysql.port'),
                'username' => config('database.connections.mysql.username'),
                'password' => config('database.connections.mysql.password')
            ];

        } catch (Exception $e) {
            throw new Exception("Failed to create tenant database: " . $e->getMessage());
        }
    }

    public function dropDatabase(string $databaseName): void
    {
        try {
            DB::statement("DROP DATABASE IF EXISTS `{$databaseName}`");
        } catch (Exception $e) {
            // Log error but don't throw - this is cleanup
            logger()->error("Failed to drop database {$databaseName}: " . $e->getMessage());
        }
    }

    public function testConnection(array $config): bool
    {
        try {
            $connection = DB::connection($config);
            $connection->getPdo();
            return true;
        } catch (Exception $e) {
            return false;
        }
    }
}
