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
            '{{Contact Name}}'              => $employee->employee_name ?? '',
            '{{Contact.name}}'              => $employee->employee_name ?? '',
            '{{Email}}'                     => $employee->email ?? '',
            '{{Source}}'                    => $employee->source ?? '',
            '{{Tag}}'                       => $employee->tag ?? '',
            '{{Project Budget}}'            => $employee->project_budget ?? '',
            '{{Job Title}}'                 => $employee->job_title ?? '',
            '{{Facebook Url}}'              => $employee->facebook_url ?? '',
            '{{Instagram Url}}'             => $employee->instagram_url ?? '',
            '{{Linkedin Url}}'              => $employee->linkedin_url ?? '',

            // 📝 Notes
            '{{Notes}}'                      => $employee->note ?? '',

            // ✅ Task
            '{{Task Assigned To}}'          => $employee->Task_Assigned_to ?? '',
            '{{Task Due Date}}'             => $employee->Task_due_date ?? '',
            '{{Task Start Time}}'           => $employee->Task_start_time ?? '',
            '{{Task Description}}'          => $employee->Task_description ?? '',
            '{{Task Status}}'               => $employee->Task_status ?? '',
            '{{Task Priority}}'             => $employee->Task_priority ?? '',

            // 📅 Appointment
            '{{Appointment Meeting Link}}'  => $employee->Appointment_meeting_link ?? '',
            '{{Appointment Title}}'         => $employee->Appointment_title ?? '',
            '{{Appointment Time}}'          => $employee->time ?? '',
            '{{Appointment Date}}'          => $employee->Appointment_date ?? '',
            '{{Appointment Description}}'   => $employee->Appointment_description ?? '',
            '{{Appointment Location}}'      => $employee->Appointment_location ?? '',

            // 🏢 Company Info
            '{{Company Name}}'              => $company->company_name ?? '',
            '{{Support Email}}'             => $company->email ?? '',
            '{{Year}}'                      => $company->year ?? now()->year,

            //Opportunity
            '{{Opportunity Name}}'          => $employee->Opportunity_name ?? '',
            '{{Opportunity Value}}'         => $employee->Opportunity_value ?? '',
            '{{Opportunity Stage}}'         => $employee->Opportunity_stage ?? '',
            '{{Opportunity Status}}'        => $employee->Opportunity_status ?? '',
            '{{Opportunity Source}}'       => $employee->Opportunity_source ?? '',
            '{{Opportunity Business Name}}'       => $employee->business_name ?? '',
            '{{Opportunity Pipeline}}'       => $employee->Opportunity_pipleline ?? '',
            '{{Opportunity Source}}'       => $employee->Opportunity_source ?? '',
        ];

        // Replace all placeholders in the HTML content
        return str_replace(array_keys($replacements), array_values($replacements), $html);
    }
}
