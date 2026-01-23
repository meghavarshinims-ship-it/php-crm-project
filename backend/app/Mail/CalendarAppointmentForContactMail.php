<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use Carbon\Carbon;

class CalendarAppointmentForContactMail extends Mailable
{
    use Queueable, SerializesModels;

    public $company;
    public $employee;
    public $appointment;
    public $contact;
    public $userTimezone;
    public $icsContent;

    public function __construct($company, $employee, $appointment, $contact = null, $userTimezone)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->appointment = $appointment;
        $this->contact = $contact;
        $this->userTimezone = $userTimezone;

        // Convert appointment times to user's timezone
        // Handle both Carbon instance and string formats
        $startTime = $this->appointment->start_time instanceof Carbon 
            ? $this->appointment->start_time->copy()->setTimezone($userTimezone)
            : Carbon::parse($this->appointment->start_time, 'UTC')->setTimezone($userTimezone);
        
        $endTime = $this->appointment->end_time instanceof Carbon
            ? $this->appointment->end_time->copy()->setTimezone($userTimezone)
            : Carbon::parse($this->appointment->end_time, 'UTC')->setTimezone($userTimezone);

        // Generate ICS content
        $this->icsContent = generateICS([
            'title'       => $this->appointment->appointment_title ?? 'Appointment with ' . ($this->employee->first_name ?? 'our team'),
            'description' =>  $this->appointment->additional_info ?? 'Appointment with ' . $this->employee->first_name . ' ' . ($this->employee->last_name ?? ''),
            'location'    => $this->appointment->person_address ?? 'Online',
            'start_time'  => $startTime,
            'end_time'    => $endTime,
            'timezone'    => $userTimezone,
            'reminder_minutes' => $this->appointment->reminder_before_minutes
        ]);
    }

    public function build()
    {
        // Handle both Carbon instance and string formats
        $start = $this->appointment->start_time instanceof Carbon
            ? $this->appointment->start_time->setTimezone($this->userTimezone)
            : Carbon::parse($this->appointment->start_time, 'UTC')->setTimezone($this->userTimezone);
        
        $end = $this->appointment->end_time instanceof Carbon
            ? $this->appointment->end_time->setTimezone($this->userTimezone)
            : Carbon::parse($this->appointment->end_time, 'UTC')->setTimezone($this->userTimezone);

        return $this->subject("Your Appointment: " . $start->format('D d M Y h:i A') . " - " . $end->format('h:i A') . " ($this->userTimezone)")
                    ->markdown('emails.appointments.contact')
                    ->with([
                        'appointment_date'       => $start->format('M j, Y'),
                        'appointment_date_time'  => $start->format('h:i A') . ' - ' . $end->format('h:i A'),
                        'contact_name' => $this->contact
                                                    ? trim(($this->contact->first_name ?? '') . ' ' . ($this->contact->last_name ?? ''))
                                                    : 'User',

                        'company'                => $this->company,
                        'employee'               => $this->employee,
                        'appoinment_description' => $this->appointment->additional_info ?? '',
                        'meeting_location'       => $this->appointment->meeting_url ?  $this->appointment->meeting_url : $this->appointment->person_address,
                        'appointment'            => $this->appointment,
                        'timezone'               => $this->userTimezone,
                    ])
                    ->attachData($this->icsContent, 'appointment.ics', [
                        'mime' => 'text/calendar',
                    ]);
    }
}
