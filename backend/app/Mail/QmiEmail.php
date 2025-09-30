<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class QmiEmail extends Mailable
{
    use Queueable, SerializesModels;

    public $toEmail;
    public $subject;
    public $messageContent;
    public $fileName;

    // Don't serialize PDF content
    protected $pdfContent;

    public function __construct($toEmail, $subject, $messageContent, $pdfContent, $fileName)
    {
        $this->toEmail = $toEmail;
        $this->subject = $subject;
        $this->messageContent = $messageContent;
        $this->fileName = $fileName;
        $this->pdfContent = $pdfContent; // Store locally, not serialized
    }

    public function build()
    {
        $mail = $this->subject($this->subject)
            ->to($this->toEmail)
            ->bcc(array_filter([
                env('MAIL_SUPPORT_ADDRESS'),
                env('MAIL_NO_REPLY_ADDRESS')
            ]))
            ->view('emails.qmi-template')
            ->with([
                'description' => $this->messageContent,
                'fileName' => $this->fileName,
            ]);

        // Attach PDF
        if ($this->pdfContent) {
            $mail->attachData($this->pdfContent, $this->fileName, [
                'mime' => 'application/pdf',
            ]);
        }

        return $mail;
    }
}
