<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Queue\SerializesModels;

class EmailMailable extends Mailable
{
    use Queueable, SerializesModels;

    public $emailLog;

    /**
     * Create a new message instance.
     */
    public function __construct($emailLog)
    {
        $this->emailLog = $emailLog;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            to: [new Address($this->emailLog->to_email)],
            cc: collect($this->emailLog->cc)->map(fn ($email) => new Address($email))->toArray(),
            bcc: collect($this->emailLog->bcc)->map(fn ($email) => new Address($email))->toArray(),
            subject: $this->emailLog->subject ?? 'Email Log',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            markdown: 'email-log',
            with: [
                'subject' => $this->emailLog->subject,
                'body' => $this->emailLog->body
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
        $attachments = $this->emailLog->getMedia('attachments');

        $data = [];

        foreach ($attachments as $attachment) {
            $data[] = Attachment::fromPath($attachment->getPath());
        }

        return $data;
    }
}
