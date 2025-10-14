<?php

namespace App\Helpers;

use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

class MailConfigHelper
{
    /**
     * Apply mail configuration dynamically.
     * Priority:
     *  1. Tenant Integration table (if tenant DB connected)
     *  2. .env fallback
     */
    public static function applyMailConfig(): void
    {
        // If tenant DB is connected, try to fetch tenant-specific mail config
        if (self::isTenantConnected()) {
            $integration = Integration::where('provider', Integration::PROVIDER_SENDGRID)
                ->where('key', 'config')
                ->first();

            if ($integration) {
                self::overrideConfig(json_decode($integration->value, true));
                return;
            }
        }

        // Otherwise fallback to .env defaults (e.g. for pre-login system mails)
        self::useEnvConfig();
    }

    /**
     * Override Laravel's mail config with given settings.
     */
    protected static function overrideConfig(array $config): void
    {
        Config::set([
            'mail.default' => $config['MAIL_MAILER'] ?? config('mail.default'),
            'mail.mailers.smtp.host' => $config['MAIL_HOST'] ?? config('mail.mailers.smtp.host'),
            'mail.mailers.smtp.port' => $config['MAIL_PORT'] ?? config('mail.mailers.smtp.port'),
            'mail.mailers.smtp.username' => $config['MAIL_USERNAME'] ?? config('mail.mailers.smtp.username'),
            'mail.mailers.smtp.password' => $config['MAIL_PASSWORD'] ?? config('mail.mailers.smtp.password'),
            'mail.from.address' => $config['MAIL_FROM_ADDRESS'] ?? config('mail.from.address'),
            'mail.from.name' => $config['MAIL_FROM_NAME'] 
                ?? config('mail.from.name') 
                ?? config('app.name'),
        ]);
    }

    /**
     * Fallback to .env values for mail.
     */
    protected static function useEnvConfig(): void
    {
        Config::set([
            'mail.default' => env('MAIL_MAILER', 'smtp'),
            'mail.mailers.smtp.host' => env('MAIL_HOST', 'smtp.mailtrap.io'),
            'mail.mailers.smtp.port' => env('MAIL_PORT', 587),
            'mail.mailers.smtp.username' => env('MAIL_USERNAME'),
            'mail.mailers.smtp.password' => env('MAIL_PASSWORD'),
            'mail.from.address' => env('MAIL_FROM_ADDRESS'),
            'mail.from.name' => env('MAIL_FROM_NAME'),
        ]);
    }

    /**
     * Check if tenant database connection is live.
     */
    protected static function isTenantConnected(): bool
    {
        try {
            DB::connection('tenant')->getPdo(); // adjust if your tenant connection name differs
            return true;
        } catch (\Exception $e) {
            return false;
        }
    }
}
