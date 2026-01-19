<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class EmailMailable extends Mailable
{
    use Queueable, SerializesModels;

    public $customMessageId;

    /**
     * Create a new message instance.
     */
    public function __construct($emailLog, $replyToEmail = null, $customMessageId = null)
    {
        $this->emailLog = $emailLog;
        $this->replyToEmail = $replyToEmail;
        $this->customMessageId = $customMessageId;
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
            ->html($this->emailLog->body);

        if ($this->replyToEmail) {
            $mail->replyTo($this->replyToEmail);
        }

        // Attachments
        $attachments = $this->emailLog->getMedia('attachments');
        foreach ($attachments as $attachment) {
            $mail->attach($attachment->getPath(), [
                'as'   => $attachment->file_name,
                'mime' => $attachment->mime_type,
            ]);
        }
        
        // Set Headers (Message-ID, In-Reply-To, References)
        $mail->withSymfonyMessage(function ($message) {
            $headers = $message->getHeaders();

            if ($this->customMessageId) {
                // Remove existing if any, set custom
               if ($headers->has('Message-ID')) {
                   $headers->remove('Message-ID');
               }
               $headers->addIdHeader('Message-ID', $this->customMessageId);
            }

            // Set In-Reply-To / References for Threading
            if (!empty($this->emailLog->in_reply_to)) {
                $headers->addTextHeader('In-Reply-To', $this->emailLog->in_reply_to);
                $headers->addTextHeader('References', $this->emailLog->references ?? $this->emailLog->in_reply_to);
            }
        });

        return $mail;
    }
}
