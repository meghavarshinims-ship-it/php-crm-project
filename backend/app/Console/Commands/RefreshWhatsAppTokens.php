<?php

namespace App\Console\Commands;

use App\Models\Company;
use App\Models\Tenant\Integration;
use App\Services\TenantService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class RefreshWhatsAppTokens extends Command
{
    /**
     * The name and signature of the console command.
     */
    ////Schedule::command('whatsapp:refresh-tokens --days=7')->weekly()->withoutOverlapping();
    protected $signature = 'whatsapp:refresh-tokens-one
                            {--tenant= : Refresh tokens for specific tenant (by ID or identifier)}
                            {--force : Force refresh all tokens regardless of expiry}
                            {--days=7 : Refresh tokens expiring within X days}';

    /**
     * The console command description.
     */
    protected $description = 'Refresh WhatsApp access tokens that are expiring soon for all tenants';

    protected $tenantService;

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Starting WhatsApp token refresh process for all tenants...');

        try {
            exit;
            
            $this->tenantService = app(TenantService::class);
            
            $tenantOption = $this->option('tenant');
            $force = $this->option('force');
            $daysThreshold = (int) $this->option('days');

            // Get tenants using the same logic as MigrateTenants
            $tenants = $tenantOption
                ? Company::where('id', $tenantOption)->orWhere('identifier', $tenantOption)->get()
                : Company::all();

            if ($tenants->isEmpty()) {
                $this->warn('No tenants found.');
                return self::SUCCESS;
            }

            $this->info("Found {$tenants->count()} tenant(s) to process.");

            $totalSuccess = 0;
            $totalFailures = 0;
            $totalSkipped = 0;

            foreach ($tenants as $company) {
                $this->info("\nProcessing tenant: {$company->identifier} (ID: {$company->id})");
                
                $result = $this->processTenantTokens($company, $force, $daysThreshold);
                
                $totalSuccess += $result['success'];
                $totalFailures += $result['failures'];
                $totalSkipped += $result['skipped'];
            }

            $this->info("\n Token refresh summary:");
            $this->info("Successful refreshes: {$totalSuccess}");
            $this->info("Failed refreshes: {$totalFailures}");
            $this->info("Skipped (not expiring): {$totalSkipped}");

            if ($totalFailures > 0) {
                $this->warn("Some tokens failed to refresh. Check logs for details.");
                return self::FAILURE;
            }

            $this->info("Token refresh completed successfully!");
            return self::SUCCESS;

        } catch (\Exception $e) {
            $this->error('Error during WhatsApp token refresh: ' . $e->getMessage());
            
            Log::error('WhatsApp token refresh command failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return self::FAILURE;
        }
    }

    /**
     * Process tokens for a specific tenant
     */
    private function processTenantTokens(Company $company, bool $force, int $daysThreshold): array
    {
        $success = 0;
        $failures = 0;
        $skipped = 0;

        try {
            // Switch to tenant database using the same method as MigrateTenants
            DB::purge('tenant');
            $this->tenantService->switchToTenantDatabase($company);
            DB::reconnect('tenant');

            $this->info("Connected to tenant database: {$company->identifier}");

            // Check if WhatsApp integration exists
            $hasWhatsAppIntegration = Integration::where('provider', Integration::PROVIDER_WHATSAPP)
                                                ->where('key', 'access_token')
                                                ->exists();

            if (!$hasWhatsAppIntegration) {
                $this->info("No WhatsApp integration found for {$company->identifier}");
                return ['success' => 0, 'failures' => 0, 'skipped' => 1];
            }

            // Get token expiration info
            $tokenExpiresAt = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'token_expires_at');
            
            if (!$tokenExpiresAt) {
                $this->warn("No token expiration date found for {$company->identifier}");
                return ['success' => 0, 'failures' => 0, 'skipped' => 1];
            }

            $expiresAt = Carbon::parse($tokenExpiresAt);
            $now = Carbon::now();
            $daysUntilExpiry = $now->diffInDays($expiresAt, false);

            $this->info("Token expires: {$expiresAt->format('Y-m-d H:i:s')} ({$daysUntilExpiry} days)");

            // Check if refresh is needed
            $needsRefresh = $force || ($daysUntilExpiry <= $daysThreshold);

            if (!$needsRefresh) {
                $this->info("Token doesn't need refresh yet (expires in {$daysUntilExpiry} days)");
                return ['success' => 0, 'failures' => 0, 'skipped' => 1];
            }

            if ($expiresAt->isPast()) {
                $this->warn("Token has already expired! Attempting refresh...");
            }

            // Perform token refresh
            $this->info("Refreshing WhatsApp token for {$company->identifier}...");
            
            if ($this->refreshTokenForTenant($company)) {
                $success++;
                $this->info("Token refreshed successfully for {$company->identifier}");
            } else {
                $failures++;
                $this->error("Failed to refresh token for {$company->identifier}");
            }

        } catch (\Exception $e) {
            $failures++;
            $this->error("Error processing {$company->identifier}: " . $e->getMessage());
            
            Log::error('Error processing tenant tokens', [
                'tenant_id' => $company->id,
                'tenant_identifier' => $company->identifier,
                'error' => $e->getMessage()
            ]);
        }

        return [
            'success' => $success,
            'failures' => $failures,
            'skipped' => $skipped
        ];
    }

    /**
     * Refresh token for current tenant
     */
    private function refreshTokenForTenant(Company $company): bool
    {
        try {
            // Get current credentials from tenant database
            $currentToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            $appId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_id');
            $appSecret = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_secret');

            if (!$currentToken || !$appId || !$appSecret) {
                throw new \Exception('Missing required credentials for token refresh');
            }

            $this->info("Using App ID: {$appId}");

            // Exchange current token for new long-lived token
            $response = Http::get('https://graph.facebook.com/v23.0/oauth/access_token', [
                'grant_type' => 'fb_exchange_token',
                'client_id' => $appId,
                'client_secret' => $appSecret,
                'fb_exchange_token' => $currentToken
            ]);

            if (!$response->successful()) {
                $errorData = $response->json();
                throw new \Exception('Facebook API error: ' . json_encode($errorData));
            }

            $newTokenData = $response->json();
            $newToken = $newTokenData['access_token'];
            $expiresIn = $newTokenData['expires_in'] ?? 5184000; // Default 60 days
            $expiresAt = Carbon::now()->addSeconds($expiresIn);

            // Update token and refresh timestamp
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'access_token', $newToken);
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'token_expires_at', $expiresAt->toISOString());
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'token_expires_in', $expiresIn);
            Integration::setValue(Integration::PROVIDER_WHATSAPP, 'last_token_refresh', Carbon::now()->toISOString());

            if (isset($newTokenData['refresh_token'])) {
                Integration::setValue(Integration::PROVIDER_WHATSAPP, 'refresh_token', $newTokenData['refresh_token']);
            }

            $daysUntilExpiry = round($expiresIn / 86400, 1);
            $this->info("New token expires: {$expiresAt->format('Y-m-d H:i:s')} ({$daysUntilExpiry} days)");

            Log::info('WhatsApp token refreshed successfully via command', [
                'tenant_id' => $company->id,
                'tenant_identifier' => $company->identifier,
                'new_expires_at' => $expiresAt->toISOString(),
                'expires_in_days' => $daysUntilExpiry
            ]);

            return true;

        } catch (\Exception $e) {
            Log::error('Error refreshing WhatsApp token via command', [
                'tenant_id' => $company->id,
                'tenant_identifier' => $company->identifier,
                'error' => $e->getMessage()
            ]);

            $this->error("Refresh failed: " . $e->getMessage());
            return false;
        }
    }
}