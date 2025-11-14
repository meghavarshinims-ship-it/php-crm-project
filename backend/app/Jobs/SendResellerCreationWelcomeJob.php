<?php

namespace App\Jobs;

use App\Mail\ResellerCreationWelcomeMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;

class SendResellerCreationWelcomeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $reseller;
    // protected $user;
    protected $employee;
     protected $password;

    /**
     * Create a new job instance.
     */
    public function __construct($reseller,$employee,$password)
    {
        $this->reseller = $reseller;
        // $this->user = $user;
        $this->employee = $employee;
          $this->password = $password; // Store password
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
                Mail::to($this->employee->work_email)->send(new ResellerCreationWelcomeMail($this->reseller, $this->employee, $this->password));
        // Mail::to($this->user->email)
        //     ->send(new CompanyRegistrationWelcomeMail($this->company, $this->user, $this->employee));
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        // Log the failure or send notification to admin
        \Log::error('reseller registration welcome email failed', [
            'reseller_id' => $this->reseller->id,
            // 'user_id' => $this->user->id,
            'error' => $exception->getMessage()
        ]);
    }
}
