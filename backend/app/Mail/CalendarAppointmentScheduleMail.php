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

    /**
     * Create a new message instance.
     */
    public function __construct($company, $employee, $appointment)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->appointment = $appointment;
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
        return new Content(
            markdown: 'emails.appointments.scheduled',
            with: [
                'company' => $this->company,
                'employee' => $this->employee,
                'appointment' => $this->appointment,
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
