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
    public $password;
    public $resetUrl; // Add reset URL property

    /**
     * Create a new message instance.
     */
    public function __construct($reseller, $employee, $password, $resetUrl) // Add resetUrl parameter
    {
        $this->reseller = $reseller;
        $this->employee = $employee;
        $this->password = $password;
        $this->resetUrl = $resetUrl; // Store reset URL
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to ' . config('app.name') . ' - Reseller Registration Successful!',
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
            markdown: 'emails.reseller.registration-welcome',
            with: [
                'reseller' => $this->reseller,
                'employee' => $this->employee,
                'password' => $this->password,
                'resetUrl' => $this->resetUrl, // Pass reset URL to view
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