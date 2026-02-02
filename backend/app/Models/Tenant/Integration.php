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
        'master_id',
        'connected_at',
        'last_sync_at',
        'status',
        'connection_order',
        'connected_account',
        'account_identifier',
        'email_name',
        'is_default'
    ];

    protected $casts = [
        'connected_at' => 'datetime',
        'last_sync_at' => 'datetime'
    ];

    // Provider constants
    const PROVIDER_WHATSAPP = 'whatsapp';
    const PROVIDER_EDIFICE = 'edifice';
    const PROVIDER_LINKHIVE = 'linkhive';
    const PROVIDER_GMAIL = 'gmail';
    const PROVIDER_OUTLOOK = 'outlook';
    const PROVIDER_TWILIO = 'twilio';
    const PROVIDER_SENDGRID = 'sendgrid';
    const PROVIDER_IMAP_SMTP = 'imap_smtp';
    const PROVIDER_GOOGLE_CALENDAR = 'google_calendar';
    const PROVIDER_GOOGLE_MAPS = 'google_maps';
    const PROVIDER_SHOPIFY = 'shopify'; // Added Shopify Provider
    const STATUS_CONNECTED = 'connected';
    const STATUS_DISCONNECTED = 'disconnected';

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

    /**
     * Get all Edifice credentials
     */
    public static function getEdificeCredentials(): array
    {
        $credentials = self::where('provider', self::PROVIDER_EDIFICE)->get();

        $result = [];
        foreach ($credentials as $credential) {
            $result[$credential->key] = $credential->value;
        }

        return $result;
    }
    /**
     * Get all LinkHive credentials
     */
    public static function getLinkHiveCredentials(): array
    {
        $credentials = self::where('provider', self::PROVIDER_LINKHIVE)->get();

        $result = [];
        foreach ($credentials as $credential) {
            $result[$credential->key] = $credential->value;
        }

        return $result;
    }

    /**
     * Check if Edifice account is created
     */
    public static function isEdificeAccountCreated(): bool
    {
        return self::where('provider', self::PROVIDER_EDIFICE)
            ->where('key', 'account_status')
            ->whereIn('value', ['created', 'disconnected'])
            ->exists();
    }
    /**
     * Check if LinkHive account is created
     */
    public static function isLinkHiveAccountCreated(): bool
    {
        return self::where('provider', self::PROVIDER_LINKHIVE)
            ->where('key', 'account_status')
            ->whereIn('value', ['created', 'disconnected'])
            ->exists();
    }

    /**
     * Get Edifice account status
     */
    public static function getEdificeAccountStatus(): ?string
    {
        return self::getValue(self::PROVIDER_EDIFICE, 'account_status');
    }
    /**
     * Get LinkHive account status
     */
    public static function getLinkHiveAccountStatus(): ?string
    {
        return self::getValue(self::PROVIDER_LINKHIVE, 'account_status');
    }

    /**
     * Set Edifice account credentials
     */
    public static function setEdificeCredentials(array $credentials): void
    {
        foreach ($credentials as $key => $value) {
            self::setValue(self::PROVIDER_EDIFICE, $key, $value);
        }
    }
    /**
     * Set LinkHive account credentials
     */
    public static function setLinkHiveCredentials(array $credentials): void
    {
        foreach ($credentials as $key => $value) {
            self::setValue(self::PROVIDER_LINKHIVE, $key, $value);
        }
    }
    /**
     * Get Edifice account status for specific user
     */
    public static function getEdificeAccountStatusForUser($userId)
    {
        $integration = self::where('provider', self::PROVIDER_EDIFICE)
            ->where('key', 'account_status')
            ->where('master_id', $userId)
            ->first();

        return $integration ? $integration->value : null;
    }

    /**
     * Check if Edifice account exists for specific user
     */
    public static function isEdificeAccountCreatedForUser($userId)
    {
        return self::where('provider', self::PROVIDER_EDIFICE)
            ->where('key', 'account_status')
            ->where('master_id', $userId)
            ->whereIn('value', ['created', 'disconnected'])
            ->exists();
    }

    /**
     * Get Edifice credentials for specific user
     */
    public static function getEdificeCredentialsForUser($userId)
    {
        $integrations = self::where('provider', self::PROVIDER_EDIFICE)
            ->where('master_id', $userId)
            ->get();

        $credentials = [];
        foreach ($integrations as $integration) {
            $credentials[$integration->key] = $integration->value;
        }

        return $credentials;
    }

    /**
     * Set Edifice credentials for specific user
     */
    public static function setEdificeCredentialsForUser($credentials, $userId)
    {
        foreach ($credentials as $key => $value) {
            self::setValueForUser(self::PROVIDER_EDIFICE, $key, $value, $userId);
        }
    }

    /**
     * Set integration value for specific user
     */
    public static function setValueForUser($provider, $key, $value, $userId)
    {
        return self::updateOrCreate(
            [
                'provider' => $provider,
                'key' => $key,
                'master_id' => $userId
            ],
            [
                'value' => $value
            ]
        );
    }
    /**
     * Get LinkHive account status for specific user
     */
    public static function getLinkHiveAccountStatusForUser($userId)
    {
        $integration = self::where('provider', self::PROVIDER_LINKHIVE)
            ->where('key', 'account_status')
            ->where('master_id', $userId)
            ->first();

        return $integration ? $integration->value : null;
    }

    /**
     * Check if LinkHive account exists for specific user
     */
    public static function isLinkHiveAccountCreatedForUser($userId)
    {
        return self::where('provider', self::PROVIDER_LINKHIVE)
            ->where('key', 'account_status')
            ->where('master_id', $userId)
            ->whereIn('value', ['created', 'disconnected'])
            ->exists();
    }

    /**
     * Get LinkHive credentials for specific user
     */
    public static function getLinkHiveCredentialsForUser($userId)
    {
        $integrations = self::where('provider', self::PROVIDER_LINKHIVE)
            ->where('master_id', $userId)
            ->get();

        $credentials = [];
        foreach ($integrations as $integration) {
            $credentials[$integration->key] = $integration->value;
        }

        return $credentials;
    }

    /**
     * Set LinkHive credentials for specific user
     */
    public static function setLinkHiveCredentialsForUser($credentials, $userId)
    {
        foreach ($credentials as $key => $value) {
            self::setValueForUser(self::PROVIDER_LINKHIVE, $key, $value, $userId);
        }
    }

    /**
     * Set an integration as default for a provider and user
     * Automatically unsets other defaults for the same provider/user
     */
    public static function setAsDefault(int $integrationId, string $provider, int $userId): bool
    {
        try {
            // Start transaction
            \DB::connection('tenant')->beginTransaction();

            // Unset all other defaults for this provider and user
            self::where('provider', $provider)
                ->where('master_id', $userId)
                ->where('key', 'credentials')
                ->update(['is_default' => false]);

            // Set the specified integration as default
            $updated = self::where('id', $integrationId)
                ->where('provider', $provider)
                ->where('master_id', $userId)
                ->where('key', 'credentials')
                ->update(['is_default' => true]);

            \DB::connection('tenant')->commit();

            return $updated > 0;
        } catch (\Exception $e) {
            \DB::connection('tenant')->rollBack();
            \Log::error('Failed to set default integration', [
                'integration_id' => $integrationId,
                'provider' => $provider,
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);
            return false;
        }
    }

    /**
     * Get the default integration for a provider and user
     */
    public static function getDefault(string $provider, int $userId)
    {
        return self::where('provider', $provider)
            ->where('master_id', $userId)
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();
    }

    /**
     * Get all connected accounts for a provider and user
     */
    public static function getConnectedAccounts(string $provider, int $userId)
    {
        return self::where('provider', $provider)
            ->where('master_id', $userId)
            ->where('key', 'credentials')
            ->orderBy('connection_order', 'asc')
            ->get();
    }

    /**
     * Get Shopify Credentials
     */
    public static function getShopifyCredentials()
    {
        $credentials = self::where('provider', self::PROVIDER_SHOPIFY)->get();

        if ($credentials->isEmpty()) {
            return null;
        }

        $result = [];
        foreach ($credentials as $credential) {
            $result[$credential->key] = $credential->value;
        }

        return $result;
    }

    /**
     * Set Shopify Credentials
     */
    public static function setShopifyCredentials(array $data)
    {
        foreach ($data as $key => $value) {
            // Skip null values to avoid database integrity errors
            if ($value === null) continue;

            self::updateOrCreate(
                [
                    'provider' => self::PROVIDER_SHOPIFY,
                    'key' => $key
                ],
                [
                    'value' => is_array($value) ? json_encode($value) : $value,
                    'status' => self::STATUS_CONNECTED,
                    'connected_at' => now(),
                    'last_sync_at' => now()
                ]
            );
        }
    }
}
