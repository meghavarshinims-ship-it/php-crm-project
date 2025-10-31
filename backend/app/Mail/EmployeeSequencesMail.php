<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class EmployeeSequencesMail extends Mailable
{
    use Queueable, SerializesModels;

    public $company;
    public $employee;
    public $sequenceStep;

    /**
     * Create a new message instance.
     */
    public function __construct($company, $employee, $sequenceStep)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->sequenceStep = $sequenceStep;
    }

    /**
     * Build the message.
     */
    public function build()
    {
        // Replace placeholders (optional)
        $htmlContent = $this->replaceTags($this->sequenceStep->content ?? '');
        $subject = $this->replaceTags($this->sequenceStep->subject ?? 'No Subject');

        return $this->from(
                $this->sequenceStep->from_email ?? config('mail.from.address'),
                $this->sequenceStep->from_name ?? config('mail.from.name')
            )
            ->subject($subject)
            ->html($htmlContent);
    }

    
    protected function replaceTags(string $html): string
    {
        $replacements = [
            '{{employee_name}}' => $this->employee->employee_name ?? '',
            '{{email}}' => $this->employee->email ?? '',
            '{{company_name}}' => $this->company->company_name ?? '',
            '{{year}}'=>$this->company->year ?? '',
            '{{support_email}}'=>$this->company->email ?? '',
        ];

        return str_replace(array_keys($replacements), array_values($replacements), $html);
    }
}
