<?php

namespace App\Jobs;

use App\Mail\ResellerCreationWelcomeMail;
use App\Models\MasterEmployee; // Make sure to import the model
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Mail;

class SendResellerCreationWelcomeJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $reseller;
    protected $employee;
    protected $password;

    /**
     * Create a new job instance.
     */
    public function __construct($reseller, $employee, $password)
    {
        $this->reseller = $reseller;
        $this->employee = $employee;
        $this->password = $password;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // Fetch the employee model from database using the ID
        $employeeModel = MasterEmployee::find($this->employee->id);
        
        if (!$employeeModel) {
            \Log::error('Employee not found for reseller welcome email', [
                'employee_id' => $this->employee->id,
                'reseller_id' => $this->reseller->id
            ]);
            return;
        }

        // Generate password reset token using the actual model instance
        $token = Password::broker('employees')->createToken($employeeModel);
        $frontendUrl = env('FRONTEND_URL');
        $resetUrl = $frontendUrl . '/reset-password?token=' . $token . '&email=' . urlencode($employeeModel->work_email);

        try {
            Mail::to($employeeModel->work_email)
                ->send(new ResellerCreationWelcomeMail(
                    $this->reseller,
                    $employeeModel, // Pass the model instance, not stdClass
                    $this->password,
                    $resetUrl
                ));
            
            \Log::info('Reseller welcome email sent successfully', [
                'reseller_id' => $this->reseller->id,
                'employee_id' => $employeeModel->id,
                'email' => $employeeModel->work_email
            ]);
        } catch (\Exception $e) {
            \Log::error('Reseller welcome email sending failed:', [
                'error' => $e->getMessage(),
                'reseller_id' => $this->reseller->id,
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
        \Log::error('Reseller registration welcome email failed', [
            'reseller_id' => $this->reseller->id,
            'employee_id' => $this->employee->id ?? 'unknown',
            'error' => $exception->getMessage(),
            'trace' => $exception->getTraceAsString()
        ]);
    }
}