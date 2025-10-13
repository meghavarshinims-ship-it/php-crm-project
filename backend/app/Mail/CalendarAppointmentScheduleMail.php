<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CalendarAppointmentScheduleMail extends Mailable
{
    use Queueable, SerializesModels;

    public $company;
    public $employee;
    public $appointment;
    public $contact;

    /**
     * Create a new message instance.
     */
    public function __construct($company, $employee, $appointment, $contact)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->appointment = $appointment;
        $this->contact = $contact;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        
        return new Envelope(
            subject: 'Appointment Scheduled with ' . $this->company['name'],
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
                'appointment_date_time' => date('h:i A', strtotime($this->appointment->start_time)).' - '.date('h:i A', strtotime($this->appointment->end_time)),
                'contact_name' => $this->contact->first_name.' '.($this->contact->last_name ?? ''),
                'company' => $this->company,
                'employee' => $this->employee,
                'appointment' => $this->appointment,
                'contact' => $this->contact,
            ],
        );
    }

    /**
     * Get the attachments for the message.
     */
    public function attachments(): array
    {
        return [];
    }
}
