<?php

namespace App\Console\Commands;

use App\Models\Company;
use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Console\Command;

class RenewOutlookSubscriptionsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'outlook:renew-subscriptions';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Renew Outlook webhook subscriptions for all tenants/employees (with refresh token support)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $tenants = Company::on('mysql')->get();

        foreach ($tenants as $company) {
            // Switch tenant DB
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            $integrations = Integration::where('provider', Integration::PROVIDER_OUTLOOK)->get();

            foreach ($integrations as $integration) {
                $config = json_decode($integration->value, true);

                if (empty($config['subscription_id']) || empty($config['refresh_token'])) {
                    continue;
                }

                $expiresAt = $config['subscription_exp'] ?? null;

                // Renew if expiring within next 24h
                if (!$expiresAt || now()->diffInHours($expiresAt, false) < 24) {
                    // 🔄 Ensure access_token is fresh
                    if (empty($config['access_token']) || now()->greaterThan($config['expires_at'] ?? now())) {
                        $response = Http::asForm()->post(config('services.microsoft.authority') . '/oauth2/v2.0/token', [
                            'client_id'     => config('services.microsoft.client_id'),
                            'client_secret' => config('services.microsoft.client_secret'),
                            'redirect_uri'  => config('services.microsoft.redirect_uri'),
                            'grant_type'    => 'refresh_token',
                            'refresh_token' => $config['refresh_token'],
                        ]);

                        $tokenResponse = $response->json();

                        if (!isset($tokenResponse['access_token'])) {
                            $this->error("❌ Failed to refresh token for tenant {$company->id}, employee {$integration->master_id}");
                            continue;
                        }

                        // Update tokens
                        $config['access_token'] = $tokenResponse['access_token'];
                        $config['expires_at']   = now()->addSeconds($tokenResponse['expires_in']);
                        if (isset($tokenResponse['refresh_token'])) {
                            $config['refresh_token'] = $tokenResponse['refresh_token']; // rotate refresh token
                        }
                    }

                    $newExp = now()->addDays(3)->toIso8601String();

                    $response = Http::withToken($config['access_token'])
                        ->patch("https://graph.microsoft.com/v1.0/subscriptions/{$config['subscription_id']}", [
                            'expirationDateTime' => $newExp
                        ]);
                        
                    if ($response->status() === 404) {
                        $this->warn("⚠️ Subscription {$config['subscription_id']} expired or deleted. Recreating...");

                        $createResponse = Http::withToken($config['access_token'])
                            ->post('https://graph.microsoft.com/v1.0/subscriptions', [
                                'changeType'        => 'created',
                                'notificationUrl'   => route('outlook.webhook'),
                                'resource'          => "/me/mailFolders('inbox')/messages",
                                'expirationDateTime'=> $newExp,
                                'clientState'       => $company->identifier . '|' . $integration->master_id,
                            ]);

                        if ($createResponse->successful()) {
                            $data = $createResponse->json();
                            $config['subscription_id']  = $data['id'];
                            $config['subscription_exp'] = $data['expirationDateTime'];

                            $integration->update([
                                'value' => json_encode($config)
                            ]);

                            $this->info("✅ Recreated subscription for tenant {$company->id}, employee {$integration->master_id}");
                        } else {
                            $this->error("❌ Failed to recreate subscription for tenant {$company->id}, employee {$integration->master_id}");
                            $this->error(json_encode($createResponse->json()));
                        }

                        continue;
                    }

                    if ($response->successful()) {
                        $data = $response->json();
                        $config['subscription_exp'] = $data['expirationDateTime'];

                        $integration->update([
                            'value' => json_encode($config)
                        ]);

                        $this->info("✅ Renewed subscription for tenant {$company->id}, employee {$integration->master_id}");
                    } else {
                        $this->error("❌ Failed to renew subscription for tenant {$company->id}, employee {$integration->master_id}");
                    }
                }
            }

            // Close connection after tenant processed
            DB::disconnect('tenant');
            DB::purge('tenant');
        }

        return Command::SUCCESS;
    }
}
