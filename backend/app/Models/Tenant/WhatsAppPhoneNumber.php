<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class WhatsAppPhoneNumber extends Model
{
    use HasFactory;

    protected $table = 'whatsapp_phone_numbers';
    
    protected $connection = 'tenant';

    protected $fillable = [
        'phone_number_id',
        'display_phone_number',
        'verified_name',
        'quality_rating',
        'is_active',
        'is_business_verified',
        'facebook_data',
        'last_verified_at'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_business_verified' => 'boolean',
        'facebook_data' => 'array',
        'last_verified_at' => 'datetime'
    ];

    // Quality rating constants
    const QUALITY_GREEN = 'GREEN';
    const QUALITY_YELLOW = 'YELLOW';
    const QUALITY_RED = 'RED';
    const QUALITY_UNKNOWN = 'UNKNOWN';

    /**
     * Scope for active phone numbers
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope for business verified numbers
     */
    public function scopeBusinessVerified($query)
    {
        return $query->where('is_business_verified', true);
    }
}