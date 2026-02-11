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
use App\Mail\CompanySupportAssistanceMail;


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
    \Log::info('SendCompanyCreationWelcomeJob Started', [
        'company_id' => $this->company->id,
        'employee_id' => $this->employee->id ?? null
    ]);

    $employeeModel = MasterEmployee::find($this->employee->id);

    if (!$employeeModel) {
        \Log::error('Employee not found for welcome email', [
            'employee_id' => $this->employee->id
        ]);
        return;
    }

    $token = Password::broker('employees')->createToken($employeeModel);
    $frontendUrl = env('FRONTEND_URL');
    $resetUrl = $frontendUrl . '/reset-password?token=' . $token . '&email=' . urlencode($employeeModel->work_email);

    try {

        // 1️⃣ Send Company Creation Welcome Mail
        Mail::to($employeeModel->work_email)
            ->send(new CompanyCreationWelcomeMail(
                $this->company,
                $employeeModel,
                $resetUrl,
                $this->password,
                $this->company->companyUrl
            ));

        \Log::info('CompanyCreationWelcomeMail Sent', [
            'email' => $employeeModel->work_email
        ]);

        // 2️⃣ Send Support Assistance Mail (NEW)
        Mail::to($employeeModel->work_email)
            ->send(new CompanySupportAssistanceMail(
                $this->company,
                $employeeModel,
                $employeeModel // you can pass same model as user/employee
            ));

        \Log::info('CompanySupportAssistanceMail Sent', [
            'email' => $employeeModel->work_email
        ]);

    } catch (\Exception $e) {
        \Log::error('Email sending failed inside SendCompanyCreationWelcomeJob', [
            'error' => $e->getMessage(),
            'employee_id' => $employeeModel->id,
            'trace' => $e->getTraceAsString()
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