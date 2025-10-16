<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class WhatsAppPhoneNumber extends Model
{
    use HasFactory;

    protected $table = 'whatsapp_phone_numbers';
    
    protected $connection = 'tenant';

    protected $fillable = [
        'phone_number_id',
        'business_account_id',
        'display_phone_number',
        'country_code',
        'country_name',
        'verified_name',
        'business_name',
        'quality_rating',
        'messaging_limit_per_24h',
        'throughput_level',
        'platform_type',
        'code_verification_status',
        'is_active',
        'is_business_verified',
        'facebook_data',
        'last_verified_at'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_business_verified' => 'boolean',
        'facebook_data' => 'array',
        'last_verified_at' => 'datetime',
        'messaging_limit_per_24h' => 'integer'
    ];

    /**
     * Get the country flag emoji based on country code
     */
    public function getCountryFlagAttribute(): ?string
    {
        $flags = [
            'US' => '🇺🇸', 'GB' => '🇬🇧', 'CA' => '🇨🇦', 'AU' => '🇦🇺',
            'DE' => '🇩🇪', 'FR' => '🇫🇷', 'ES' => '🇪🇸', 'IT' => '🇮🇹',
            'BR' => '🇧🇷', 'MX' => '🇲🇽', 'AR' => '🇦🇷', 'IN' => '🇮🇳',
            'JP' => '🇯🇵', 'KR' => '🇰🇷', 'CN' => '🇨🇳', 'SG' => '🇸🇬',
            'AE' => '🇦🇪', 'SA' => '🇸🇦', 'ZA' => '🇿🇦', 'NG' => '🇳🇬',
            'EG' => '🇪🇬', 'KE' => '🇰🇪', 'GH' => '🇬🇭', 'ZM' => '🇿🇲',
            'ZW' => '🇿🇼', 'SD' => '🇸🇩'
        ];

        return $flags[$this->country_code] ?? '🌍';
    }

    /**
     * Get formatted messaging limit with "per 24 Hr" suffix
     */
    public function getFormattedMessagingLimitAttribute(): string
    {
        return $this->messaging_limit_per_24h . ' Messages / 24 Hr';
    }

    /**
     * Get status badge color
     */
    public function getStatusBadgeAttribute(): string
    {
        return match($this->quality_rating) {
            'GREEN' => 'success',
            'YELLOW' => 'warning', 
            'RED' => 'danger',
            default => 'secondary'
        };
    }

    /**
     * Scope for active phone numbers
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope for verified phone numbers
     */
    public function scopeVerified($query)
    {
        return $query->where('is_business_verified', true);
    }
}