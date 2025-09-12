<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Integration extends Model
{
    protected $connection = 'tenant';
    
    use HasFactory;

    protected $fillable = [
        'provider',
        'key',
        'value',
        'connected_at',
        'last_sync_at',
        'status',
    ];

    protected $casts = [
        'connected_at' => 'datetime',
        'last_sync_at' => 'datetime'
    ];

    // Provider constants
    const PROVIDER_WHATSAPP = 'whatsapp';
    const PROVIDER_TELEGRAM = 'telegram';
    const PROVIDER_EMAIL = 'email';

    /**
     * Get value by provider and key
     */
    public static function getValue(string $provider, string $key, $default = null)
    {
        $integration = self::where('provider', $provider)
                          ->where('key', $key)
                          ->first();
        
        return $integration ? $integration->value : $default;
    }

    /**
     * Set value for provider and key
     */
    public static function setValue(string $provider, string $key, $value): void
    {
        self::updateOrCreate(
            ['provider' => $provider, 'key' => $key],
            [
                'value' => $value,
                'last_sync_at' => now()
            ]
        );
    }

    /**
     * Get all WhatsApp credentials
     */
    public static function getWhatsAppCredentials(): array
    {
        $credentials = self::where('provider', self::PROVIDER_WHATSAPP)->get();
        
        $result = [];
        foreach ($credentials as $credential) {
            $result[$credential->key] = $credential->value;
        }
        
        return $result;
    }

    /**
     * Check if WhatsApp is connected
     */
    public static function isWhatsAppConnected(): bool
    {
        return self::where('provider', self::PROVIDER_WHATSAPP)
                  ->where('key', 'access_token')
                  ->exists();
    }
}