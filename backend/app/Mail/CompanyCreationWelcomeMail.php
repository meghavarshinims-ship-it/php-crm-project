<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CompanyCreationWelcomeMail extends Mailable
{
    use Queueable, SerializesModels;

    public $company;
    public $employee;
    public $resetUrl;
    public $companyUrl;
    public $password;

    /**
     * Create a new message instance.
     */
    public function __construct($company, $employee, $resetUrl, $password, $companyUrl)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->password = $password;
        $this->resetUrl = $resetUrl;
        $this->companyUrl = $companyUrl;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to ' . $this->company->name . ' - Company Registration Successful!',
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
            markdown: 'emails.companycreate.registration-welcome',
            with: [
                'company' => $this->company,
                'employee' => $this->employee,
                'user' => $this->employee,
                'password' => $this->password,
                'resetUrl' => $this->resetUrl,
                'companyUrl' => $this->companyUrl,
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