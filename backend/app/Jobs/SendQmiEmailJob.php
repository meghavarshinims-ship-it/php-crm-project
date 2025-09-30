<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use App\Mail\QmiEmail;
use App\Models\Tenant\Lot;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Log;

class SendQmiEmailJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $toEmail;
    public $subject;
    public $messageContent;
    public $fileName;
    public $lotId;

    /**
     * Create a new job instance.
     */
    public function __construct($toEmail, $subject, $messageContent, $fileName, $lotId)
    {
        $this->toEmail = $this->cleanString($toEmail);
        $this->subject = $this->cleanString($subject);
        $this->messageContent = $this->cleanString($messageContent);
        $this->fileName = $this->cleanString($fileName);
        $this->lotId = $lotId;
    }

    /**
     * Clean string to ensure UTF-8 compatibility
     */
    private function cleanString($string)
    {
        if (is_null($string)) {
            return '';
        }

        $string = mb_convert_encoding($string, 'UTF-8', 'UTF-8');
        $string = iconv('UTF-8', 'UTF-8//IGNORE', $string);
        return trim($string);
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            // Get the lot and generate PDF within the job
            $lot = Lot::where('id', $this->lotId)
                ->where('is_qmi', 1)
                ->first();

            if (!$lot) {
                log::error("Lot not found for QMI email: " . $this->lotId);
                return;
            }

            // Generate PDF here to avoid serialization issues
            $pdfContent = $this->generatePdf($lot);

            // Send email
            Mail::send(new QmiEmail(
                $this->toEmail,
                $this->subject,
                $this->messageContent,
                $pdfContent,
                $this->fileName
            ));

            log::info("QMI email sent successfully to: " . $this->toEmail);

        } catch (\Exception $e) {
            log::error('SendQmiEmailJob failed: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Generate PDF for the lot
     */
    private function generatePdf($lot)
    {
        try {
            $categoryIds = [6, 7];
            $isOnline = true;

            $lotWithRelations = Lot::where('id', $lot->id)
                ->where('is_qmi', 1)
                ->with([
                    'community.city',
                    'community.state',
                    'community.country',
                    'homeDesign.homeDesignStory',
                    'homeDesign' => function ($query) use ($categoryIds, $isOnline) {
                        $query->with(['homeDesignStory'])
                            ->withFilteredFiles($categoryIds, $isOnline);
                    },
                    'lotStatus'
                ])
                ->first();

            if (!$lotWithRelations->homeDesign) {
                throw new \Exception('Home design not found for this lot');
            }

            // Prepare data for PDF
            $pdfData = app(\App\Http\Controllers\Api\LotController::class)->preparePdfData($lotWithRelations);

            // Generate PDF
            $pdf = Pdf::loadView('pdf.qmi', $pdfData);

            // Set PDF options
            $pdf->setPaper('a4', 'portrait');
            $pdf->setOption('enable-local-file-access', true);
            $pdf->setOption('isRemoteEnabled', true);
            $pdf->setOption('isHtml5ParserEnabled', true);
            $pdf->setOption('dpi', 96);
            $pdf->setOption('defaultFont', 'Arial');

            return $pdf->output();

        } catch (\Exception $e) {
            log::error('PDF generation failed in job: ' . $e->getMessage());
            throw new \Exception('PDF generation failed: ' . $e->getMessage());
        }
    }
}
