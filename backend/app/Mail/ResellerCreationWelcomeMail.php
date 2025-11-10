<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ResellerCreationWelcomeMail extends Mailable
{
    use Queueable, SerializesModels;

    public $reseller;
    public $employee;

    /**
     * Create a new message instance.
     */
    public function __construct($reseller, $employee) // Changed parameters to match usage
    {
        $this->reseller = $reseller;
        $this->employee = $employee;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to ' . config('app.name') . ' - Reseller Registration Successful!', // Updated subject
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
            markdown: 'emails.reseller.registration-welcome', // You might want a separate reseller template
            with: [
                'reseller' => $this->reseller, // Changed from company to reseller
                'employee' => $this->employee,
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