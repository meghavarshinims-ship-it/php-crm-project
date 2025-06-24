<?php

namespace App\Jobs;

use App\Mail\EmployeeRegistrationMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;

class SendEmployeeRegistrationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $company;
    protected $employee;
    protected $password;

    /**
     * Create a new job instance.
     */
    public function __construct($company, $employee,$password)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->password = $password;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        Mail::to($this->employee->email)
            ->send(new EmployeeRegistrationMail($this->company, $this->employee, $this->password));
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        // Log the failure or send notification to admin
        \Log::error('Emoployee registration email failed', [
            'company_id' => $this->company->id,
            'employee_id' => $this->employee->id,
            'error' => $exception->getMessage()
        ]);
    }
}
