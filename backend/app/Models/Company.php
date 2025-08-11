<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Company extends Model
{
    protected $connection = 'mysql';

    protected $fillable = [
        'name',
        'slug',
        'identifier',
        'database_name',
        'email',
        'phone',
        'address',
        'status',
        'settings'
    ];

    protected $casts = [
        'settings' => 'array'
    ];

    /**
     * Get the full identifier URL
     */
    public function getCompanyUrlAttribute(): string
    {
        $domain = config('app.domain', 'yourdomain.com');
        $envValue = config('app.env', 'production');
        $protocol = 'http';
        if($envValue == 'production'){
            $protocol = 'https';
        }
        if ($this->createSubDomainOrNot()) {
            // Use subdomain for tenant
            return "{$protocol}://{$this->identifier}.{$domain}";
        }else{
            return "{$protocol}://{$domain}/{$this->identifier}";
        }

    }
    public function createSubDomainOrNot(){
        return filter_var(env('USE_SUBDOMAIN_FOR_TENANT', false), FILTER_VALIDATE_BOOLEAN);
    }

    /**
     * Alternative: Get identifier URL with custom domain
     */
    public function getCompanyUrl(?string $customDomain = null): string
    {
        $domain = $customDomain ?? config('app.domain', 'yourdomain.com');
        $envValue = config('app.env', 'production');
        $protocol = 'http';
        if($envValue == 'production'){
            $protocol = 'https';
        }
        return "{$protocol}://{$this->identifier}.{$domain}";
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function database(): HasOne
    {
        return $this->hasOne(CompanyDatabase::class);
    }

    public function superAdmin()
    {
        return $this->users()->where('role', 'super_admin')->first();
    }

}
