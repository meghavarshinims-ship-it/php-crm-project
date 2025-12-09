<?php

namespace App\Models\Tenant;

use App\Models\BusinessIndustry;
use App\Models\BusinessRegion;
use App\Models\BusinessRegistrationType;
use App\Models\BusinessType;
use App\Models\City;
use App\Models\Company as MasterCompany;
use App\Models\Country;
use App\Models\State;
use App\Models\Timezone;
use App\Models\Category;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Company extends Model
{
    use SoftDeletes, AuditableFieldsTrait;

    protected $connection = 'tenant';

    public $incrementing = false; // <- Important, UUID is not auto-increment
    protected $keyType = 'string'; // <- UUID is stored as string

    protected $guarded = [];

    protected $appends = [
        'logo','favicon'
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function masterCompany()
    {
        return $this->belongsTo(MasterCompany::class, "company_id");
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function country()
    {
        return $this->belongsTo(Country::class);
    }

    public function state()
    {
        return $this->belongsTo(State::class);
    }

    public function timezone()
    {
        return $this->belongsTo(Timezone::class);
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function businessType()
    {
        return $this->belongsTo(BusinessType::class);
    }

    public function businessIndustry()
    {
        return $this->belongsTo(BusinessIndustry::class);
    }

    public function businessRegistrationType()
    {
        return $this->belongsTo(BusinessRegistrationType::class);
    }

    public function businessRegions()
    {
        return $this->belongsToMany(BusinessRegion::class, 'company_business_region', "company_id", "business_region_id");
    }

    public function getLogoAttribute()
    {
        $logo = $this->attributes['logo'] ?? null;

        return $logo ? url("storage/{$logo}") : null;
    }
    public function getFaviconAttribute()
{
    $favicon = $this->attributes['favicon'] ?? null;
    return $favicon ? url("storage/{$favicon}") : null;
}

    public function employees()
{
    return $this->hasMany(Employee::class, 'company_id', 'id');
}

    /**
     * Get Stripe connection status from master company
     */
    public function getStripeConnectedAttribute(): bool
    {
        return $this->masterCompany?->stripe_connected ?? false;
    }

    /**
     * Get Stripe account ID from master company
     */
    public function getStripeAccountIdAttribute(): ?string
    {
        return $this->masterCompany?->stripe_account_id ?? null;
    }

    /**
     * Check if Stripe is connected (helper method)
     */
    public function isStripeConnected(): bool
    {
        return $this->stripe_connected ?? false;
    }

}