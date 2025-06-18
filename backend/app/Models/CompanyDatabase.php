<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CompanyDatabase extends Model
{
    protected $fillable = [
        'company_id',
        'database_name',
        'host',
        'username',
        'password',
        'port'
    ];

    protected $hidden = [
        'password'
    ];

    protected $casts = [
        'port' => 'integer'
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    /**
     * Get the database connection configuration array
     */
    public function getConnectionConfig(): array
    {
        return [
            'driver' => 'mysql',
            'host' => $this->host,
            'port' => $this->port,
            'database' => $this->database_name,
            'username' => $this->username,
            'password' => decrypt($this->password),
            'charset' => 'utf8mb4',
            'collation' => 'utf8mb4_unicode_ci',
            'prefix' => '',
            'strict' => true,
            'engine' => null,
            'options' => extension_loaded('pdo_mysql') ? array_filter([
                \PDO::MYSQL_ATTR_SSL_CA => env('MYSQL_ATTR_SSL_CA'),
            ]) : [],
        ];
    }

    /**
     * Get just the database name without cPanel prefix (for local development)
     */
    public function getDatabaseNameWithoutPrefix(): string
    {
        if ($this->isProductionEnvironment()) {
            $prefix = config('cpanel.username', '') . '_';
            return str_replace($prefix, '', $this->database_name);
        }

        return $this->database_name;
    }

    /**
     * Get just the username without cPanel prefix (for local development)
     */
    public function getUsernameWithoutPrefix(): string
    {
        if ($this->isProductionEnvironment()) {
            $prefix = config('cpanel.username', '') . '_';
            return str_replace($prefix, '', $this->username);
        }

        return $this->username;
    }

    /**
     * Check if we're in production environment
     */
    protected function isProductionEnvironment(): bool
    {
        return config('app.env') === 'production';
    }

    /**
     * Test the database connection
     */
    public function testConnection(): bool
    {
        try {
            $config = $this->getConnectionConfig();
            $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['database']}";
            $pdo = new \PDO($dsn, $config['username'], $config['password'], [
                \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION
            ]);

            // Test with a simple query
            $pdo->query('SELECT 1');
            return true;

        } catch (\Exception $e) {
            \Log::error('Database connection test failed', [
                'database' => $this->database_name,
                'host' => $this->host,
                'error' => $e->getMessage()
            ]);
            return false;
        }
    }

    /**
     * Get database information for debugging
     */
    public function getDatabaseInfo(): array
    {
        return [
            'database_name' => $this->database_name,
            'database_name_without_prefix' => $this->getDatabaseNameWithoutPrefix(),
            'username' => $this->username,
            'username_without_prefix' => $this->getUsernameWithoutPrefix(),
            'host' => $this->host,
            'port' => $this->port,
            'environment' => $this->isProductionEnvironment() ? 'production' : 'local',
            'connection_test' => $this->testConnection()
        ];
    }

    /**
     * Scope for active company databases
     */
    public function scopeActive($query)
    {
        return $query->whereHas('company', function ($q) {
            $q->where('status', 'active');
        });
    }
}
