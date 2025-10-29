<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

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
        'password', // ✅ Add password field
        'reseller_logo',
         'employee_id',
        'status',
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
    public function companies()
    {
        return $this->hasMany(Company::class, 'reseller_id');
    }

    /**
     * ✅ Accessor: get logo full URL
     */
    public function getResellerLogoUrlAttribute(): ?string
    {
        if ($this->reseller_logo) {
            return asset('storage/' . $this->reseller_logo);
        }
        return null;
    }
}