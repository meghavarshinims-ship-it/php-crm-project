<?php

namespace App\Console\Commands;

use App\Services\BillingService;
use Illuminate\Console\Command;

class ProcessBillingNotificationCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'process-billing-notification-jobs';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process pending billing notification jobs per company';

    public function __construct(
        private readonly BillingService $billingService
    ) {
        parent::__construct();
    }

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🚀 Starting automated billing invoice generation (with email + Stripe link)...');

        $summary = $this->billingService->generateScheduledInvoices();

        $this->line('');
        $this->info("✅ Invoices generated: {$summary['generated']}");
        $this->info("➖ Billings skipped: {$summary['skipped']}");

        if (!empty($summary['errors'])) {
            $this->line('');
            $this->error('⚠️ Some billings failed during processing:');

            foreach ($summary['errors'] as $error) {
                $billingId = $error['billing_id'] ?? 'N/A';
                $companyId = $error['company_id'] ?? 'N/A';
                $message = $error['message'] ?? 'Unknown error';

                $this->error(" - Billing ID {$billingId} (Company ID {$companyId}): {$message}");
            }
        }

        $this->line('');
        $this->info('🎯 Billing automation complete.');

        return Command::SUCCESS;
    }

    
}
