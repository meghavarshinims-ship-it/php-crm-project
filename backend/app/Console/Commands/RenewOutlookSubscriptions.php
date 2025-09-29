<?php

namespace App\Console\Commands;

use App\Models\Company;
use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Console\Command;

class RenewOutlookSubscriptions extends Command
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
    protected $description = 'Renew Outlook webhook subscriptions for all tenants/employees';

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

                if (empty($config['subscription_id']) || empty($config['access_token'])) {
                    continue;
                }

                $expiresAt = $config['subscription_exp'] ?? null;

                // Renew if expiring within next 24h
                if (!$expiresAt || now()->diffInHours($expiresAt, false) < 24) {
                    $newExp = now()->addDays(3)->toIso8601String();

                    $response = Http::withToken($config['access_token'])
                        ->patch("https://graph.microsoft.com/v1.0/subscriptions/{$config['subscription_id']}", [
                            'expirationDateTime' => $newExp
                        ]);

                    if ($response->successful()) {
                        $data = $response->json();
                        $config['subscription_exp'] = $data['expirationDateTime'];

                        $integration->update([
                            'value' => json_encode($config)
                        ]);

                        $this->info("Renewed subscription for tenant {$company->id}, employee {$integration->master_id}");
                    } else {
                        $this->error("Failed to renew subscription for tenant {$company->id}, employee {$integration->master_id}");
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
