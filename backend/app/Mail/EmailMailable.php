<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class EmailMailable extends Mailable
{
    use Queueable, SerializesModels;

    public $emailLog;
    public $replyToEmail;

    /**
     * Create a new message instance.
     */
    public function __construct($emailLog,$replyToEmail = null)
    {
        $this->emailLog = $emailLog;
        $this->replyToEmail = $replyToEmail;
    }

    /**
     * Build the message.
     */
    public function build()
    {
        $mail = $this->subject($this->emailLog->subject ?? 'Email Log')
            ->to($this->emailLog->to_email)
            ->cc($this->emailLog->cc ?? [])
            ->bcc($this->emailLog->bcc ?? [])
            ->html($this->emailLog->body); // render raw HTML body

        if ($this->replyToEmail) {
            $mail->replyTo($this->replyToEmail);
        }

        // Attachments (if any)
        $attachments = $this->emailLog->getMedia('attachments');
        foreach ($attachments as $attachment) {
            $mail->attach($attachment->getPath(), [
                'as'   => $attachment->file_name,
                'mime' => $attachment->mime_type,
            ]);
        }

        return $mail;
    }
}
