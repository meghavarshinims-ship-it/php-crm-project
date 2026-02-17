<?php

namespace App\Jobs\Middleware;

use App\Models\Company;
use App\Services\EmailService;
use Closure;
use Illuminate\Support\Facades\Log;

class CheckEmailSubscription
{
    protected $company;
    protected $type;

    public function __construct(?Company $company = null, string $type = 'system')
    {
        $this->company = $company;
        $this->type = $type;
    }

    public function handle($job, Closure $next)
    {
        // If no company context, we can't check, so proceed (or block depending on policy)
        // Here we proceed to be safe for legacy code.
        if (!$this->company) {
            return $next($job);
        }

        // Refresh model in case status changed while in queue
        $this->company->refresh();

        if (!EmailService::canSend($this->company, $this->type)) {
            Log::info("Skipping queued email for Company {$this->company->id} due to unsubscribe/preferences.");
            // Return nothing to cancel the job silently as completed
            return;
        }

        return $next($job);
    }
}
