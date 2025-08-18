<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\MessageService;
use Illuminate\Support\Facades\Log;

class FetchTwilioMessagesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'twilio:fetch-messages {--days=1 : Number of days to look back for messages} {--limit=50 : Maximum number of messages to fetch} {--tenant= : Process messages for a specific tenant only}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fetch incoming SMS and WhatsApp messages from Twilio and store them in the appropriate tenant database';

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
        $this->info('Starting Twilio message fetch process...');

        try {
            // Calculate date range
            $daysBack = $this->option('days');
            $limit = $this->option('limit');
            $tenantFilter = $this->option('tenant');
            $dateFrom = now()->subDays($daysBack);

            $this->info("Fetching messages from {$dateFrom->format('Y-m-d H:i:s')} to now (max: {$limit})");
            
            if ($tenantFilter) {
                $this->info("Filtering for tenant: {$tenantFilter}");
            }

            // Fetch messages from Twilio
            $messages = $this->messageService->fetchMessages($dateFrom, $limit);

            $this->info("Found " . count($messages) . " messages from Twilio");

            // Debug: Show message directions
            $this->info("Message directions found:");
            $directions = [];
            foreach ($messages as $message) {
                $directions[] = $message->direction;
                $this->line("  - {$message->sid}: {$message->direction} (from: {$message->from} to: {$message->to})");
            }
            $this->newLine();

            $processedCount = 0;
            $skippedCount = 0;
            $errorCount = 0;

            // Create progress bar for better UX
            $progressBar = $this->output->createProgressBar(count($messages));
            $progressBar->start();

            foreach ($messages as $message) {
                dd($message);
                $this->line("\nProcessing message: {$message->sid}");
                
                // Check if this message should be captured (ONLY inbound messages)
                if (!$this->messageService->shouldCaptureMessage($message)) {
                    $this->line("  → Skipped: Message direction not captured (outbound/outbound-api)");
                    $progressBar->advance();
                    $skippedCount++;
                    continue;
                }
                
                $this->line("  → Direction OK (inbound), checking if already processed...");
                
                // Skip if already processed (check by Twilio SID)
                if ($this->messageService->isMessageAlreadyProcessed($message->sid)) {
                    $this->line("  → Skipped: Message already processed");
                    $progressBar->advance();
                    $skippedCount++;
                    continue;
                }
                
                $this->line("  → Processing message...");
                
                // Process the message
                $result = $this->messageService->processIncomingMessage($message);
                
                if ($result) {
                    $this->line("  → ✓ Successfully processed");
                    $processedCount++;
                } else {
                    $this->line("  → ⚠ Processing failed");
                    $skippedCount++;
                }
                $progressBar->advance();
            }

            $progressBar->finish();
            $this->newLine(2);

            $this->info(str_repeat('=', 50));
            $this->info("Processing Summary:");
            $this->info("✓ Processed: {$processedCount}");
            $this->info("⚠ Skipped: {$skippedCount}");
            $this->info("✗ Errors: {$errorCount}");
            $this->info("Total: " . count($messages));
            $this->info(str_repeat('=', 50));

            // Show some statistics if messages were processed
            if ($processedCount > 0) {
                $this->showStatistics();
            }

        } catch (\Exception $e) {
            $this->error("Failed to fetch messages from Twilio: " . $e->getMessage());
            Log::error('Twilio fetch command failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return 1;
        }

        return 0;
    }

    /**
     * Show message statistics for all tenants
     */
    private function showStatistics(): void
    {
        $this->newLine();
        $this->info('Message Statistics by Tenant:');
        $this->info(str_repeat('-', 40));

        $companies = \App\Models\Company::all();
        
        foreach ($companies as $company) {
            try {
                $stats = $this->messageService->getTenantMessageStats($company, 7);
                
                if (!empty($stats)) {
                    $this->line("📱 {$company->identifier}:");
                    $this->line("   Total: {$stats['total_messages']} | Recent (7d): {$stats['recent_messages']}");
                    $this->line("   SMS: {$stats['sms_count']} | WhatsApp: {$stats['whatsapp_count']}");
                    $this->line("   Unread: {$stats['unread_messages']}");
                    $this->newLine();
                }
            } catch (\Exception $e) {
                $this->warn("⚠ Could not get stats for {$company->identifier}: " . $e->getMessage());
            }
        }
    }

    /**
     * Check if a message is a reply that should be captured
     */
    private function shouldCaptureMessage($message): bool
    {
        // Log message details for debugging
        Log::info('Checking message direction', [
            'sid' => $message->sid,
            'direction' => $message->direction,
            'from' => $message->from,
            'to' => $message->to,
            'body' => substr($message->body, 0, 100) . '...'
        ]);

        // We want to capture:
        // 1. Inbound messages (messages coming TO your Twilio number)
        // 2. Outbound messages (replies FROM your Twilio number that you want to log)
        
        if ($message->direction === 'inbound') {
            return true; // External contact sending message to you
        }
        
        if ($message->direction === 'outbound' || $message->direction === 'outbound-api') {
            return true; // Your system's replies that should be captured
        }

        return false;
    }
}
