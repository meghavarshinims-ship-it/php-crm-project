<?php

namespace App\Console\Commands;

use App\Models\Company;
use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Console\Command;
use Carbon\Carbon;

class RenewOutlookSubscriptionsCommand extends Command
{
    protected $signature = 'outlook:renew-subscriptions';
    protected $description = 'Renew Outlook webhook subscriptions for all tenants/employees (only reply tracking)';

    public function handle()
    {
        $tenants = Company::on('mysql')->get();

        foreach ($tenants as $company) {
            // 🔹 Switch to tenant DB
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            $integrations = Integration::where('provider', Integration::PROVIDER_OUTLOOK)->get();

            foreach ($integrations as $integration) {
                $config = json_decode($integration->value, true);

                if (empty($config['refresh_token'])) {
                    continue;
                }

                $expiresAt = isset($config['subscription_exp']) ? Carbon::parse($config['subscription_exp']) : null;
                $shouldRenew = !$expiresAt || now()->diffInHours($expiresAt, false) < 24;

                if (!$shouldRenew) continue;

                // 🔄 Refresh Access Token if Expired
                if (empty($config['access_token']) || now()->greaterThan(Carbon::parse($config['expires_at'] ?? now()))) {
                    $tokenResponse = Http::asForm()->post(config('services.microsoft.authority') . '/oauth2/v2.0/token', [
                        'client_id'     => config('services.microsoft.client_id'),
                        'client_secret' => config('services.microsoft.client_secret'),
                        'redirect_uri'  => config('services.microsoft.redirect_uri'),
                        'grant_type'    => 'refresh_token',
                        'refresh_token' => $config['refresh_token'],
                    ])->json();

                    if (isset($tokenResponse['error']) && $tokenResponse['error'] === 'invalid_grant') {
                        $this->warn("⚠️ Refresh token expired for tenant {$company->id}, employee {$integration->master_id}. Removing integration.");
                        $integration->delete();
                        continue;
                    }

                    if (!isset($tokenResponse['access_token'])) {
                        $this->error("❌ Failed to refresh token for tenant {$company->id}, employee {$integration->master_id}");
                        continue;
                    }

                    $config['access_token'] = $tokenResponse['access_token'];
                    $config['expires_at'] = now()->addSeconds($tokenResponse['expires_in']);
                    if (isset($tokenResponse['refresh_token'])) {
                        $config['refresh_token'] = $tokenResponse['refresh_token']; // rotate refresh token
                    }
                }

                $newExp = now()->addDays(3)->toIso8601String();

                // 🔹 Try renewing existing subscription first
                $subscriptionId = $config['subscription_id'] ?? null;

                $response = null;
                if ($subscriptionId) {
                    $response = Http::withToken($config['access_token'])
                        ->patch("https://graph.microsoft.com/v1.0/subscriptions/{$subscriptionId}", [
                            'expirationDateTime' => $newExp,
                        ]);
                }

                // 🔸 If subscription is missing/expired, recreate it
                if (!$response || $response->status() === 404 || $response->failed()) {
                    $this->warn("⚠️ Subscription missing or expired for tenant {$company->id}, employee {$integration->master_id}. Recreating...");

                    // Clean up old values
                    unset($config['subscription_id'], $config['subscription_exp']);

                    $createResponse = Http::withToken($config['access_token'])
                        ->post('https://graph.microsoft.com/v1.0/subscriptions', [
                            'changeType'         => 'created',
                            'notificationUrl'    => route('outlook.webhook'),
                            'resource'           => "/me/mailFolders('inbox')/messages",
                            'expirationDateTime' => $newExp,
                            'clientState'        => $company->identifier . '|' . $integration->master_id,
                        ]);

                    if ($createResponse->successful()) {
                        $data = $createResponse->json();
                        $config['subscription_id']  = $data['id'];
                        $config['subscription_exp'] = $data['expirationDateTime'];

                        $integration->update(['value' => json_encode($config)]);
                        $this->info("✅ Recreated subscription for tenant {$company->id}, employee {$integration->master_id}");
                    } else {
                        $this->error("❌ Failed to recreate subscription for tenant {$company->id}, employee {$integration->master_id}");
                        $this->error(json_encode($createResponse->json()));
                    }

                    continue;
                }

                // ✅ Renewed successfully
                $data = $response->json();
                $config['subscription_exp'] = $data['expirationDateTime'] ?? $newExp;
                $integration->update(['value' => json_encode($config)]);
                $this->info("✅ Renewed subscription for tenant {$company->id}, employee {$integration->master_id}");

                usleep(300000); // avoid throttling
            }

            DB::disconnect('tenant');
            DB::purge('tenant');
        }

        return Command::SUCCESS;
    }
}
