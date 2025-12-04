<?php

namespace App\Jobs;

use App\Mail\EmployeeRegistrationMail;
use App\Models\Tenant\Employee;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SendEmployeeRegistrationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $company;
    protected $employee;
    protected $password;

    /**
     * Create a new job instance.
     */
    public function __construct($company, $employee, $password)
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
        $employeeModel = $this->employee;
        
        if (!$employeeModel) {
            return;
        }
        
        $resetUrl = null;
        $signinUrl = null;
        
        if (!empty($employeeModel->work_email)) {
            // Generate reset URL
            $token = Password::broker('employees')->createToken($employeeModel);
            $frontendUrl = env('FRONTEND_URL');
            $resetUrl = $frontendUrl . '/reset-password?token=' . $token . '&email=' . urlencode($employeeModel->work_email);
            
            // Generate sign-in URL
            $signinUrl = $frontendUrl . '/sign-in';
        }

        if (!empty($employeeModel->work_email)) {
            // Prepare employee object for email
            $employeeObj = new \stdClass();
            $employeeObj->id = $employeeModel->id;
            $employeeObj->name = $employeeModel->first_name . ' ' . ($employeeModel->last_name ?? '');
            $employeeObj->username = $employeeModel->username;
            $employeeObj->email = $employeeModel->work_email;
            
            Mail::to($employeeModel->work_email)
                ->send(new EmployeeRegistrationMail(
                    $this->company,
                    $employeeObj,
                    $this->password,
                    $resetUrl,
                    $signinUrl
                ));
        }
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        // Silent failure handling
    }
}