<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Support\Facades\Storage;


class Reseller extends Authenticatable
{
    use HasFactory, SoftDeletes, HasApiTokens, Notifiable;

    protected $table = 'resellers';

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'name',
        'contact_person',
        'phone_number',
        'email',
        'password', 
        'reseller_logo',
        'favicon',
         'employee_id',
        'status',
          'business_name',
        'business_niche',
        'business_phone',
        'address',
        'country_id',
        'state_id', 
        'city_id',
        'zip'
    ];

    /**
     * The attributes that should be hidden for serialization.
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'deleted_at' => 'datetime',
    ];

    /**
     * ✅ Relationship: one reseller has many companies
     */
  public function getResellerLogoUrlAttribute()
    {
        if (!$this->reseller_logo) {
            return null;
        }
        
        return Storage::disk('public')->url($this->reseller_logo);
    }

    /**
     * Relationship with companies
     */
    public function companies()
    {
        return $this->hasMany(Company::class);
    }
   public function countryData()
{
    return $this->belongsTo(\App\Models\Country::class, 'country_id');
}

public function stateData()
{
    return $this->belongsTo(\App\Models\State::class, 'state_id');
}

public function cityData()
{
    return $this->belongsTo(\App\Models\City::class, 'city_id');
}

}