<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Carbon\Carbon;

class CalendarAppointmentScheduleMail extends Mailable
{
    use Queueable, SerializesModels;

    public $company;
    public $employee;
    public $appointment;
    public $contact;
    public $icsContent;
    public $calendar;

    /**
     * Create a new message instance.
     */
    public function __construct($company, $employee, $appointment, $contact = null,$calendar)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->appointment = $appointment;
        $this->contact = $contact;
        $this->calendar = $calendar;
        $timezone = $this->calendar->timezone->name ?? 'UTC';

        // Convert appointment times to calendar timezone
        // Handle both Carbon instance and string formats
        $startTime = $this->appointment->start_time instanceof Carbon
            ? $this->appointment->start_time->copy()->setTimezone($timezone)
            : Carbon::parse($this->appointment->start_time, 'UTC')->setTimezone($timezone);
        
        $endTime = $this->appointment->end_time instanceof Carbon
            ? $this->appointment->end_time->copy()->setTimezone($timezone)
            : Carbon::parse($this->appointment->end_time, 'UTC')->setTimezone($timezone);
        // Generate ICS content dynamically
        $this->icsContent = generateICS([
            'title' => $this->appointment->appointment_title ?? 'Appointment with ' . $this->company['name'],
            'description' => $this->appointment->additional_info ?? 'Appointment Scheduled',
            'location' => $this->appointment->person_address ?? 'Online',
            'start_time'  => $startTime,
            'end_time'    => $endTime,
            'timezone' => $timezone,
            'reminder_minutes' => $this->appointment->reminder_before_minutes,
        ]);
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $timezone = $this->calendar->timezone->name ?? 'UTC';
        
        // Handle both Carbon instance and string formats
        $start = $this->appointment->start_time instanceof Carbon
            ? $this->appointment->start_time->setTimezone($timezone)
            : Carbon::parse($this->appointment->start_time, 'UTC')->setTimezone($timezone);
        
        $end = $this->appointment->end_time instanceof Carbon
            ? $this->appointment->end_time->setTimezone($timezone)
            : Carbon::parse($this->appointment->end_time, 'UTC')->setTimezone($timezone);

        $startFormatted = $start->format('D d M Y h:i A');
        $endFormatted = $end->format('h:i A');

        $subject = sprintf(
            'Appointment Scheduled with %s: %s - %s (%s) (%s)',
            $this->company['name'],                 // ramesh
            $startFormatted,                        // Wed 15 Oct 2025 10:00 AM
            $endFormatted,                          // 11:00 AM
            $timezone,                              // IST
            $this->employee->work_email             // vijayvijay2284@gmail.com
        );

        return new Envelope(
            subject: $subject,
            from: config('mail.from.address'),
            replyTo: config('mail.support.address', config('mail.from.address')),
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        $url = 'https://'.env('APP_DOMAIN');

        return new Content(
            markdown: 'emails.appointments.scheduled',
            with: [
                'url' => $url.'/sign-in',
                'appointment_url' => $url.'/'.$this->company['name'].'/calendar-view',
                'appointment_date' => date('M j, Y', strtotime($this->appointment->start_time)),
                'appointment_date_time' => date('h:i A', strtotime($this->appointment->start_time))
                                         .' - '.date('h:i A', strtotime($this->appointment->end_time)),
                'appoinment_description' => $this->appointment->additional_info ?? '',
                'meeting_location'       => $this->appointment->meeting_url ?  $this->appointment->meeting_url : $this->appointment->person_address,
                'contact_name' => $this->contact
                                        ? trim(($this->contact->first_name ?? '') . ' ' . ($this->contact->last_name ?? ''))
                                        : 'User',
                'company' => $this->company,
                'employee' => $this->employee,
                'appointment' => $this->appointment,
            ],
        );
    }

    /**
     * Attach the ICS calendar file.
     */
    public function build(): self
    {
        return $this->attachData($this->icsContent, 'appointment.ics', [
            'mime' => 'text/calendar',
        ]);
    }
}
