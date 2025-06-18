<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Company extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'subdomain',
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
     * Get the full subdomain URL
     */
    public function getSubdomainUrlAttribute(): string
    {
        $domain = config('app.domain', 'yourdomain.com');
        $envValue = config('app.env', 'production');
        $protocol = 'http';
        if($envValue == 'production'){
            $protocol = 'https';
        }
        return "{$protocol}://{$this->subdomain}.{$domain}";
    }

    /**
     * Alternative: Get subdomain URL with custom domain
     */
    public function getSubdomainUrl(?string $customDomain = null): string
    {
        $domain = $customDomain ?? config('app.domain', 'yourdomain.com');
        $envValue = config('app.env', 'production');
        $protocol = 'http';
        if($envValue == 'production'){
            $protocol = 'https';
        }
        return "{$protocol}://{$this->subdomain}.{$domain}";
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
