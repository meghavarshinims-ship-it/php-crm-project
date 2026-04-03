<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class ReportMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $reportData;
    public $recipientName;

    public function __construct(array $reportData, string $recipientName = 'User')
    {
        $this->reportData = $reportData;
        $this->recipientName = $recipientName;
    }

    public function build()
    {
        $subject = "Opportunity Report – {$this->reportData['duration_label']} ({$this->reportData['start_date']} - {$this->reportData['end_date']})";

        return $this->subject($subject)
                    ->view('emails.reports.opportunity');
    }
}
