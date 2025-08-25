<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class CampaignMail extends Mailable
{
    use Queueable, SerializesModels;

    public $htmlContent;
    public $textContent;
    public $subjectLine;
    public $campaignId;
    public $recipientId;

    public function __construct($htmlContent, $textContent, $subjectLine, $campaignId, $recipientId)
    {
        $this->htmlContent = $htmlContent;
        $this->textContent = $textContent;
        $this->subjectLine = $subjectLine;
        $this->campaignId = $campaignId;
        $this->recipientId = $recipientId;
    }

    public function build()
    {
        $mail = $this->subject($this->subjectLine)
            ->from(config('mail.from.address'), config('mail.from.name'))
            ->view('emails.campaign.campaign')
            ->with(['htmlContent' => $this->htmlContent]);

        if ($this->textContent) {
            $mail->text('emails.campaign.campaign_plain')->with(['textContent' => $this->textContent]);
        }

        $mail->withSwiftMessage(function ($message) {
            $message->getHeaders()->addTextHeader('X-Campaign-ID', $this->campaignId);
            $message->getHeaders()->addTextHeader('X-Recipient-ID', $this->recipientId);
        });

        return $mail;
    }
}