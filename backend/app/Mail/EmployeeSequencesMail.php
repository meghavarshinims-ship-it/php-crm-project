<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use App\Enums\SequenceTemplateTags as Tags;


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

    public function build()
    {
        // Replace placeholders (optional)
        $htmlContent = $this->replaceTags($this->sequenceStep->content ?? '');
        $subject = $this->replaceTags($this->sequenceStep->subject ?? 'No Subject');

        $fromAddress = config('mail.from.address');
        $fromName = $this->sequenceStep->from_name ?? config('mail.from.name');

        $mail = $this->from($fromAddress, $fromName)
            ->subject($subject)
            ->html($htmlContent);

        if (!empty($this->sequenceStep->from_email)) {
            $mail->replyTo($this->sequenceStep->from_email, $fromName);
        }

        return $mail;
    }


    protected function replaceTags(string $html): string
    {
        $employee = $this->employee ?? (object)[];
        $company  = $this->company ?? (object)[];

        $replacements = [
            // 👤 Contact Info
            Tags::CONTACT_NAME->value       => $employee->employee_name ?? '',
            Tags::CONTACT_NAME_ALT->value   => $employee->employee_name ?? '',
            Tags::EMAIL->value              => $employee->email ?? '',
            Tags::SOURCE->value             => $employee->source ?? '',
            Tags::TAG->value                => $employee->tag ?? '',
            Tags::PROJECT_BUDGET->value     => $employee->project_budget ?? '',
            Tags::JOB_TITLE->value          => $employee->job_title ?? '',
            Tags::FACEBOOK_URL->value       => $employee->facebook_url ?? '',
            Tags::INSTAGRAM_URL->value      => $employee->instagram_url ?? '',
            Tags::LINKEDIN_URL->value       => $employee->linkedin_url ?? '',

            // 📝 Notes
            Tags::NOTES->value              => $employee->note ?? '',

            // ✅ Task
            Tags::TASK_ASSIGNED_TO->value   => $employee->Task_Assigned_to ?? '',
            Tags::TASK_DUE_DATE->value      => $employee->Task_due_date ?? '',
            Tags::TASK_START_TIME->value    => $employee->Task_start_time ?? '',
            Tags::TASK_DESCRIPTION->value   => $employee->Task_description ?? '',
            Tags::TASK_STATUS->value        => $employee->Task_status ?? '',
            Tags::TASK_PRIORITY->value      => $employee->Task_priority ?? '',

            // 📅 Appointment
            Tags::APPOINTMENT_MEETING_LINK->value   => $employee->Appointment_meeting_link ?? '',
            Tags::APPOINTMENT_TITLE->value          => $employee->Appointment_title ?? '',
            Tags::APPOINTMENT_TIME->value           => $employee->time ?? '',
            Tags::APPOINTMENT_DATE->value           => $employee->Appointment_date ?? '',
            Tags::APPOINTMENT_DESCRIPTION->value    => $employee->Appointment_description ?? '',
            Tags::APPOINTMENT_LOCATION->value       => $employee->Appointment_location ?? '',

            // 🏢 Company Info
            Tags::COMPANY_NAME->value       => $company->company_name ?? '',
            Tags::SUPPORT_EMAIL->value      => $company->email ?? '',
            Tags::YEAR->value               => $company->year ?? now()->year,

            // 💼 Opportunity
            Tags::OPPORTUNITY_NAME->value           => $employee->Opportunity_name ?? '',
            Tags::OPPORTUNITY_VALUE->value          => $employee->Opportunity_value ?? '',
            Tags::OPPORTUNITY_STAGE->value          => $employee->Opportunity_stage ?? '',
            Tags::OPPORTUNITY_STATUS->value         => $employee->Opportunity_status ?? '',
            Tags::OPPORTUNITY_SOURCE->value         => $employee->Opportunity_source ?? '',
            Tags::OPPORTUNITY_BUSINESS_NAME->value  => $employee->business_name ?? '',
            Tags::OPPORTUNITY_PIPELINE->value       => $employee->Opportunity_pipleline ?? '',
        ];

        // Replace all placeholders in the HTML content
        return str_replace(array_keys($replacements), array_values($replacements), $html);
    }
}
