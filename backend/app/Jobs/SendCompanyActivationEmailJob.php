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
    protected string $type; // send | resend | expired
    protected ?string $ipAddress;
    protected ?string $userAgent;
    protected ?string $url;

    /**
     * Create a new job instance.
     */
    public function __construct(
        Company $company,
        $verification,
        string $type = 'send', // send | resend | expired
        ?string $ipAddress = null,
        ?string $userAgent = null,
        ?string $url = null
    ) {
        $this->company = $company;
        $this->verification = $verification;
        $this->type = $type;
        $this->ipAddress = $ipAddress;
        $this->userAgent = $userAgent;
        $this->url = $url;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // 🎯 Decide audit event names based on mail type
        if ($this->type === 'resend') {
            $successEvent = 'activation_email_resent';
            $failEvent    = 'activation_email_resend_failed';
        } 
        elseif ($this->type === 'expired') {
            $successEvent = 'expired_activation_email_sent';
            $failEvent    = 'expired_activation_email_failed';
        } 
        else {
            $successEvent = 'activation_email_sent';
            $failEvent    = 'activation_email_failed';
        }
        
        try {
            Mail::to($this->company->email)->send(
                new CompanyActivationMail($this->company, $this->verification)
            );
            
            $this->company->audits()->create([
                'event' => $successEvent,
                'ip_address' => $this->ipAddress,
                'user_agent' => $this->userAgent,
                'url' => $this->url,
                'old_values' => [],
                'new_values' => [
                    'email' => $this->company->email,
                    'token' => $this->verification->token,
                    'token_expires_in_hours' => 48,
                    'mail_type' => $this->type,
                ],
            ]);

            Log::info('Company activation email sent', [
                'company_id' => $this->company->id,
                'company_email' => $this->company->email,
                'token' => $this->verification->token,
            ]);
        } catch (\Exception $e) {
             // 🔴 FAILED AUDIT
            $this->company->audits()->create([
                'event' => $failEvent,
                'ip_address' => $this->ipAddress,
                'user_agent' => $this->userAgent,
                'url' => $this->url,
                'old_values' => [],
                'new_values' => [
                    'email' => $this->company->email,
                    'mail_type' => $this->type,
                    'error' => $e->getMessage(),
                ],
            ]);
            
            Log::error('Failed to send company activation email', [
                'company_id' => $this->company->id,
                'company_email' => $this->company->email,
                'error' => $e->getMessage(),
            ]);

            throw $e;
        }
    }
}
