<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Jobs\ProcessEmailLeadsJob;

class ProcessEmailLeads extends Command
{
    protected $signature = 'leads:process 
                            {--tenant= : Specific tenant ID}
                            {--employee= : Specific employee ID to process leads for}
                            {--source= : Specific source (gmail/outlook) to process}
                            {--limit=50 : Maximum number of emails to process per source}
                            {--mark-read=true : Mark emails as read after processing}
                            {--sync : Run synchronously instead of dispatching to queue}';

    protected $description = 'Automatically fetch and process leads from email integrations';

    public function handle()
    {
        $tenantOption = $this->option('tenant') ?? 29;
        $employeeId = $this->option('employee');
        $source = $this->option('source');
        $limit = (int)$this->option('limit');
        $markRead = $this->option('mark-read') === 'true';
        $runSync = $this->option('sync');

        if ($runSync) {
            $this->info('🚀 Running email lead processing synchronously...');
            ProcessEmailLeadsJob::dispatchSync($tenantOption, $employeeId, $source, $limit, $markRead);
            $this->info('✅ Lead processing completed!');
        } else {
            $this->info('🚀 Dispatching email lead processing job to queue...');
            ProcessEmailLeadsJob::dispatch($tenantOption, $employeeId, $source, $limit, $markRead);
            $this->info('✅ Job dispatched successfully! Check your queue worker for processing status.');
        }

        return 0;
    }

}