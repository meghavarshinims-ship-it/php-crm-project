<?php

namespace App\Jobs;

use App\Mail\CompanyCreationWelcomeMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;

class SendCompanyCreationWelcomeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $company;
    // protected $user;
    protected $employee;

    /**
     * Create a new job instance.
     */
    public function __construct($company,$employee)
    {
        $this->company = $company;
        // $this->user = $user;
        $this->employee = $employee;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
                Mail::to($this->employee->work_email)->send(new CompanyCreationWelcomeMail($this->company, $this->employee));
        // Mail::to($this->user->email)
        //     ->send(new CompanyRegistrationWelcomeMail($this->company, $this->user, $this->employee));
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        // Log the failure or send notification to admin
        \Log::error('Company registration welcome email failed', [
            'company_id' => $this->company->id,
            // 'user_id' => $this->user->id,
            'error' => $exception->getMessage()
        ]);
    }
}
