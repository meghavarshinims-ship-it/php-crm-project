<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Mail;
use App\Models\MasterEmployee;
use App\Mail\CompanyCreationWelcomeMail;

class SendCompanyCreationWelcomeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $company;
    public $employee;
    public $password;

    public function __construct($company, $employee, $password)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->password = $password;
    }

    public function handle()
    {
        $employeeModel = MasterEmployee::find($this->employee->id);
        
        if (!$employeeModel) {
            \Log::error('Employee not found for welcome email', ['employee_id' => $this->employee->id]);
            return;
        }

        $token = Password::broker('employees')->createToken($employeeModel);
        $frontendUrl = env('FRONTEND_URL');
        $resetUrl = $frontendUrl . '/reset-password?token=' . $token . '&email=' . urlencode($employeeModel->work_email);

        try {
            Mail::to($employeeModel->work_email)
                ->send(new CompanyCreationWelcomeMail(
                    $this->company,
                    $employeeModel,
                    $resetUrl,
                    $this->password,
                    $this->company->companyUrl
                ));
        } catch (\Exception $e) {
            \Log::error('Email sending failed:', [
                'error' => $e->getMessage(),
                'employee_id' => $employeeModel->id
            ]);
            throw $e;
        }
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        \Log::error('Company registration welcome email failed', [
            'company_id' => $this->company->id,
            'employee_id' => $this->employee->id ?? 'unknown',
            'error' => $exception->getMessage()
        ]);
    }
}