<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Mail\Mailables\Address;
use App\Mail\BaseMailable;


class CompanyRegistrationWelcomeMail extends BaseMailable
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
    // public function envelope(): Envelope
    // {
    //     return new Envelope(

    //      subject: 'Welcome to Arches CRM – Your Account is Now Active',
    //         from: config('mail.from.address'),
    //         replyTo: config('mail.support.address', config('mail.from.address')),
    //     );
    // }
       public function envelope(): Envelope
{
    return new Envelope(
        subject: 'Welcome to Arches CRM – Your Account is Now Active',
        from: new Address(
            config('mail.from.address'),
            config('mail.from.name')
        ),
        replyTo: [
            new Address(
                config('mail.support.address', config('mail.from.address')),
                config('mail.from.name')
            )
        ],
    );
}
    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
           view: 'emails.company.registration-welcome',
            with: [
                'company' => $this->company,
                'user' => $this->user,
                "employee" => $this->employee,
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