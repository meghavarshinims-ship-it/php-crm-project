<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Category;

use Illuminate\Support\Str;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Auditable;

class Company extends Model implements AuditableContract
{
    use SoftDeletes, Auditable;

    // Use AuditLog for Master DB Auditing
    public function getAuditImplementation(): string
    {
        return \App\Models\AuditLog::class;
    }

    public function audits(): \Illuminate\Database\Eloquent\Relations\MorphMany
    {
        return $this->morphMany(\App\Models\AuditLog::class, 'auditable');
    }

    protected $connection = 'mysql';
    protected $guarded = ["id"];
    protected $casts = [
        'settings' => 'array',
        'email_preferences' => 'array',
        'email_unsubscribed_at' => 'datetime',
        'arches_connected' => 'boolean'
    ];

    /**
     * Auto-generate unsubscribe token on creation
     */
    protected static function booted()
    {
        static::creating(function ($company) {
            if (empty($company->unsubscribe_token)) {
                $company->unsubscribe_token = (string) Str::uuid();
            }
            if (empty($company->email_preferences)) {
                $company->email_preferences = [
                    'marketing' => true,
                    'system' => true,
                    'billing' => true
                ];
            }
        });
    }

    /**
     * Check if company has unsubscribed from all emails
     */
    public function isUnsubscribed(): bool
    {
        return !is_null($this->email_unsubscribed_at);
    }

    /**
     * Check if company accepts specific email type
     */
    public function hasEmailPreference(string $type): bool
    {
        // If globally unsubscribed, return false immediately
        if ($this->isUnsubscribed()) {
            return false;
        }

        // If no preferences set, assume true (opt-out model)
        if (empty($this->email_preferences)) {
            return true;
        }

        // Check specific preference (default to true if key missing)
        return $this->email_preferences[$type] ?? true;
    }

    /**
     * Unsubscribe company from all emails
     */
    public function unsubscribe(): void
    {
        $this->update(['email_unsubscribed_at' => now()]);
    }

    
    // ✅ GOOD: Removed logo from appends
    // protected $appends = ['logo'];
    
    protected $dates = ['deleted_at'];

    // ✅ GOOD: Removed the logo accessor that was causing issues
    // No getLogoAttribute method - let controller handle URL formatting

    public function getCompanyUrlAttribute(): string
    {
        $domain = config('app.domain', 'yourdomain.com');
        $envValue = config('app.env', 'production');
        $protocol = 'http';
        if($envValue == 'production'){
            $protocol = 'https';
        }
        if ($this->createSubDomainOrNot()) {
            return "{$protocol}://{$this->identifier}.{$domain}";
        }else{
            return "{$protocol}://{$domain}/{$this->identifier}";
        }
    }

    public function createSubDomainOrNot(){
        return filter_var(env('USE_SUBDOMAIN_FOR_TENANT', false), FILTER_VALIDATE_BOOLEAN);
    }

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

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function database(): HasOne
    {
        return $this->hasOne(CompanyDatabase::class);
    }

    public function superAdmin()
    {
        return $this->users()->where('role', 'super_admin')->first();
    }

    public function businessRegions()
    {
        return $this->belongsToMany(BusinessRegion::class, 'company_business_region', "company_id", "business_region_id");
    }
}