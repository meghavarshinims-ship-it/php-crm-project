<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Reseller extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'resellers';

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'name',
        'contact_person',
        'phone_number',
        'email',
        'reseller_logo',
        'status', // ✅ add if you added status column in migration
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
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
