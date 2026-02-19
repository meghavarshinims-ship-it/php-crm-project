<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
use App\Models\Company;
use App\Models\EmailVerification;
use App\Mail\CompanyActivationMail;
use Illuminate\Support\Facades\Log;

class SendCompanyActivationEmailJob implements ShouldQueue
{
    use Queueable;

    public $company;
    public $verification;

    /**
     * Create a new job instance.
     */
    public function __construct(Company $company,  $verification)
    {
        $this->company = $company;
        $this->verification = $verification;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            Mail::to($this->company->email)->send(
                new CompanyActivationMail($this->company, $this->verification)
            );

            Log::info('Company activation email sent', [
                'company_id' => $this->company->id,
                'company_email' => $this->company->email,
                'token' => $this->verification->token,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send company activation email', [
                'company_id' => $this->company->id,
                'company_email' => $this->company->email,
                'error' => $e->getMessage(),
            ]);

            throw $e;
        }
    }
}
