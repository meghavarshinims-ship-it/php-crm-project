<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use App\Mail\BaseMailable;

class CompanySupportAssistanceMail extends BaseMailable
{
    use Queueable, SerializesModels;

    public $company;
    public $user;
    public $employee;

    /**
     * Create a new message instance.
     */
    public function __construct($company, $user, $employee)
    {
        $this->company = $company;
        $this->user = $user;
        $this->employee = $employee;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "We’re Here to Help – Arches CRM Support",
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
            markdown: 'emails.company.support-assistance',
            with: [
                'company' => $this->company,
                'user' => $this->user,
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
