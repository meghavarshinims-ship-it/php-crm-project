<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Mpdf\Mpdf;

class InvoiceMail extends Mailable
{
    use Queueable, SerializesModels;

    public $invoice;
    public $addressLine;
    public $amountDue;
    public $taxAmount;
    public $totalAmount;
    public $subjectLine; 
    public $paidAmount = 0;
    public $stripePaymentLink;

    /**
     * Create a new message instance.
     */
public function __construct($invoice, $addressLine, $amountDue, $taxAmount, $totalAmount, $paidAmount, $subjectLine = null)
{
    $this->invoice = $invoice;
    $this->addressLine = $addressLine;
    $this->amountDue = $amountDue;
    $this->taxAmount = $taxAmount;
    $this->totalAmount = $totalAmount;
    $this->subjectLine = $subjectLine ?? 'Your ' . config('app.name') . ' Invoice';
    $this->paidAmount = $paidAmount ?? 0;
    
    // ✅ CRITICAL: Ensure stripe_payment_link is properly set
    $this->stripePaymentLink = $invoice['stripe_payment_link'] ?? null;
    
    // ✅ DEBUG: Log what we're receiving
    \Log::info("🎯 InvoiceMail Constructor - Final Check:", [
        'stripe_payment_link_received' => $invoice['stripe_payment_link'] ?? 'NOT FOUND',
        'stripe_payment_link_set' => $this->stripePaymentLink,
        'invoice_id' => $invoice['id'] ?? 'unknown',
        'all_invoice_keys' => array_keys($invoice)
    ]);
}
    /**
     * Define the email subject and metadata.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->subjectLine,
        );
    }

    /**
     * Email body view (not PDF).
     */
    public function content(): Content
    {
        \Log::info("📧 InvoiceMail Content - Stripe Link for view:", [
            'stripe_payment_link' => $this->stripePaymentLink,
            'invoice_id' => $this->invoice['id'] ?? 'unknown'
        ]);

        return new Content(
            view: 'emails.invoice',
            with: [
                'invoice' => $this->invoice,
                'addressLine' => $this->addressLine,
                'amountDue' => $this->amountDue,
                'taxAmount' => $this->taxAmount,
                'totalAmount' => $this->totalAmount,
                'paidAmount' => $this->paidAmount,
                'stripePaymentLink' => $this->stripePaymentLink, // ✅ This passes to view
            ],
        );
    }

    /**
     * Dynamically generate and attach the invoice PDF using mPDF.
     */
    public function attachments(): array
    {
        // Render the invoice Blade view as HTML
        $html = view('pdf.invoice', [
            'invoice' => $this->invoice,
            'addressLine' => $this->addressLine,
            'amountDue' => $this->amountDue,
            'taxAmount' => $this->taxAmount,
            'totalAmount' => $this->totalAmount,
            'paidAmount' => $this->paidAmount,
        ])->render();

        // Generate PDF using mPDF
        $mpdf = new Mpdf();
        $mpdf->WriteHTML($html);
        $pdfContent = $mpdf->Output('', 'S');

        // Return the PDF as an in-memory attachment
        return [
            Attachment::fromData(fn() => $pdfContent, 'invoice-' . $this->invoice['id'] . '.pdf')
                ->withMime('application/pdf')
        ];
    }
}