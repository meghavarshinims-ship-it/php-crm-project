<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Category;

class Company extends Model
{
    use SoftDeletes;

    protected $connection = 'mysql';
    protected $guarded = ["id"];
    protected $casts = ['settings' => 'array'];
    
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