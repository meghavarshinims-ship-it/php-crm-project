<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Company;
use App\Models\CompanyDatabase;
use App\Models\Tenant\Contact;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

class CreateTestContactCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'create:test-contact {--phone=+918866148738 : Phone number for test contact} {--tenant= : Specific tenant identifier}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Create a test contact with the specified phone number for testing Twilio message processing';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $phoneNumber = $this->option('phone');
        $tenantIdentifier = $this->option('tenant');

        $this->info("Creating test contact with phone number: {$phoneNumber}");

        // Get companies
        $companies = Company::with('database')->get();
        
        if ($companies->count() === 0) {
            $this->error('No tenant companies found!');
            return 1;
        }

        $this->info("Found " . $companies->count() . " tenant(s):");
        foreach ($companies as $company) {
            $this->line("  - {$company->identifier} ({$company->name})");
        }

        // Select company
        $company = null;
        if ($tenantIdentifier) {
            $company = $companies->where('identifier', $tenantIdentifier)->first();
            if (!$company) {
                $this->error("Tenant '{$tenantIdentifier}' not found!");
                return 1;
            }
        } else {
            $company = $companies->first();
            $this->info("Using first tenant: {$company->identifier}");
        }

        try {
            // Switch to tenant database
            $this->info("Switching to tenant database: {$company->database->database_name}");
            
            $config = $company->database->getConnectionConfig();
            Config::set('database.connections.tenant', $config);
            DB::purge('tenant');
            DB::reconnect('tenant');

            // Check if contact already exists
            $existingContact = Contact::where('phone_no', $phoneNumber)->first();
            if ($existingContact) {
                $this->warn("Contact with phone {$phoneNumber} already exists in tenant {$company->identifier}");
                $this->line("Contact ID: {$existingContact->id}");
                $this->line("Name: {$existingContact->first_name} {$existingContact->last_name}");
                return 0;
            }

            // Create test contact
            $contact = Contact::create([
                'first_name' => 'Test',
                'last_name' => 'Contact',
                'phone_no' => $phoneNumber,
                'email' => 'test@example.com',
                'send_sms' => true,
                'send_whatsapp_sms' => true,
                'status' => 'active'
            ]);

            $this->info("✓ Test contact created successfully!");
            $this->line("Contact ID: {$contact->id}");
            $this->line("Name: {$contact->first_name} {$contact->last_name}");
            $this->line("Phone: {$contact->phone_no}");
            $this->line("Tenant: {$company->identifier}");

            // Reset to master database
            DB::setDefaultConnection('mysql');
            DB::purge('tenant');

            $this->newLine();
            $this->info("Now you can test the Twilio message processing:");
            $this->line("php artisan twilio:fetch-messages --days=1 --limit=10");

            return 0;

        } catch (\Exception $e) {
            $this->error("Failed to create test contact: " . $e->getMessage());
            
            // Reset to master database on error
            DB::setDefaultConnection('mysql');
            DB::purge('tenant');
            
            return 1;
        }
    }
}
