<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use App\Mail\BaseMailable;

class EmployeeRegistrationMail extends BaseMailable
{
    use Queueable, SerializesModels;

    public $company;
    public $employee;
    public $password;
    public $resetUrl;
    public $signinUrl;  

    /**
     * Create a new message instance.
     */
    public function __construct($company, $employee, $password, $resetUrl = null, $signinUrl = null)
    {
        $this->company = $company;
        $this->employee = $employee;
        $this->password = $password;
        $this->resetUrl = $resetUrl;
        $this->signinUrl = $signinUrl;  
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to ' . $this->company->name . ' - Your Account Details',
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
            markdown: 'emails.employee.registration',
            with: [
                'company' => $this->company,
                'employee' => $this->employee,
                'password' => $this->password,
                'resetUrl' => $this->resetUrl,
                'signinUrl' => $this->signinUrl, 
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