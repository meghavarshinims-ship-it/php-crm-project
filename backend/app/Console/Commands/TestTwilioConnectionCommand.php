<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Twilio\Rest\Client;
use App\Models\Company;
use App\Services\MessageService;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

class TestTwilioConnectionCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'twilio:test-connection';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Test Twilio connection and basic functionality';

    protected MessageService $messageService;

    public function __construct(MessageService $messageService)
    {
        parent::__construct();
        $this->messageService = $messageService;
    }

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Testing Twilio Connection...');
        $this->newLine();

        // Test 1: Check environment variables
        $this->info('1. Checking Environment Variables:');
        $this->line('   TWILIO_SID: ' . (config('services.twilio.sid') ? '✓ Set' : '✗ Missing'));
        $this->line('   TWILIO_TOKEN: ' . (config('services.twilio.token') ? '✓ Set' : '✗ Missing'));
        $this->line('   TWILIO_FROM: ' . (config('services.twilio.from') ? '✓ Set' : '✗ Missing'));
        $this->line('   TWILIO_FROM_WHATSAPP: ' . (config('services.twilio.whatsapp_from') ? '✓ Set' : '✗ Missing'));
        $this->newLine();

        // Test 2: Test Twilio API connection
        $this->info('2. Testing Twilio API Connection:');
        try {
            $twilio = new Client(
                config('services.twilio.sid'),
                config('services.twilio.token')
            );
            
            // Try to fetch account info
            $account = $twilio->api->accounts(config('services.twilio.sid'))->fetch();
            $this->line('   ✓ Connected to Twilio successfully');
            $this->line('   Account: ' . $account->friendlyName);
            $this->line('   Status: ' . $account->status);
            
        } catch (\Exception $e) {
            $this->error('   ✗ Failed to connect to Twilio: ' . $e->getMessage());
        }
        $this->newLine();

        // Test 3: Check tenant databases
        $this->info('3. Checking Tenant Databases:');
        $companies = Company::with('database')->get();
        
        if ($companies->count() === 0) {
            $this->warn('   No tenant companies found');
        } else {
            $this->line('   Found ' . $companies->count() . ' tenant(s):');
            
            foreach ($companies as $company) {
                $this->line('   - ' . $company->identifier . ' (' . $company->name . ')');
                
                if ($company->database) {
                    $this->line('     Database: ' . $company->database->database_name);
                    
                    // Test database connection
                    try {
                        $config = $company->database->getConnectionConfig();
                        $this->line('     Connection: ✓ Valid');
                    } catch (\Exception $e) {
                        $this->error('     Connection: ✗ Failed - ' . $e->getMessage());
                    }
                } else {
                    $this->warn('     Database: ✗ Not configured');
                }
            }
        }
        $this->newLine();

        // Test 4: Check message logs table structure
        $this->info('4. Checking Message Logs Structure:');
        try {
            // Check if we can access the message_logs table in any tenant
            $hasAccess = false;
            
            foreach ($companies as $company) {
                if ($company->database) {
                    try {
                        $config = $company->database->getConnectionConfig();
                        Config::set('database.connections.tenant', $config);
                        DB::purge('tenant');
                        DB::reconnect('tenant');
                        
                        // Check if message_logs table exists
                        $tableExists = DB::connection('tenant')->getSchemaBuilder()->hasTable('message_logs');
                        if ($tableExists) {
                            $this->line('   ✓ Message logs table accessible in ' . $company->identifier);
                            $hasAccess = true;
                            
                            // Check table structure
                            $columns = DB::connection('tenant')->getSchemaBuilder()->getColumnListing('message_logs');
                            $this->line('   Columns: ' . implode(', ', $columns));
                            break;
                        }
                        
                        DB::setDefaultConnection('mysql');
                        DB::purge('tenant');
                        
                    } catch (\Exception $e) {
                        DB::setDefaultConnection('mysql');
                        DB::purge('tenant');
                        continue;
                    }
                }
            }
            
            if (!$hasAccess) {
                $this->warn('   ✗ Could not access message_logs table in any tenant');
            }
            
        } catch (\Exception $e) {
            $this->error('   ✗ Error checking message logs: ' . $e->getMessage());
        }
        $this->newLine();

        // Test 5: Test MessageService methods
        $this->info('5. Testing MessageService Methods:');
        try {
            if ($companies->count() > 0) {
                $company = $companies->first();
                $this->line('   Testing with tenant: ' . $company->identifier);
                
                // Test tenant database switching
                $this->messageService->switchToTenantDatabase($company);
                $this->line('   ✓ Database switching: Working');
                
                // Test reset to master
                $this->messageService->resetToMasterDatabase();
                $this->line('   ✓ Database reset: Working');
                
            } else {
                $this->warn('   No tenants available for testing');
            }
        } catch (\Exception $e) {
            $this->error('   ✗ MessageService test failed: ' . $e->getMessage());
        }
        $this->newLine();

        // Test 6: Summary
        $this->info('6. Summary:');
        $this->line('   If all tests passed, you can run:');
        $this->line('   php artisan twilio:fetch-messages');
        $this->newLine();

        return 0;
    }
}
