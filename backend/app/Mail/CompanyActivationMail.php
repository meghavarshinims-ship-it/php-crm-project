<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use App\Models\Company;
use App\Models\EmailVerification;
use App\Mail\BaseMailable;

class CompanyActivationMail extends BaseMailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $company;
    public $verification;
    public $activationUrl;

    /**
     * Create a new message instance.
     */
    public function __construct(Company $company, EmailVerification $verification)
    {
        $this->company = $company;
        $this->verification = $verification;
        $this->activationUrl = config('app.frontend_url') . '/activate-account?token=' . $verification->token;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Activate Your ' . config('app.name') . ' Account',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.company-activation',
            with: [
                'companyName' => $this->company->name,
                'activationUrl' => $this->activationUrl,
                'expiresAt' => $this->verification->expires_at->format('M d, Y h:i A'),
                'expiryHours' => 48,
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
