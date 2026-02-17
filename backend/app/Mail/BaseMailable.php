<?php

namespace App\Mail;

use App\Models\Company;
use App\Services\EmailService;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Mail\Mailables\Headers;

use App\Jobs\Middleware\CheckEmailSubscription;

abstract class BaseMailable extends Mailable
{
    use Queueable, SerializesModels;
    
    /** 
     * The company associated with this email
     * @var Company|null 
     */
    protected $companyForHeaders;

    /**
     * Configure unsubscribe headers for the email
     * Call this in your constructor
     */
    protected function setCompanyForUnsubscribe(Company $company)
    {
        $this->companyForHeaders = $company;
        return $this;
    }

    /**
     * Get the headers for the message.
     * Child classes should call this or merge with their own headers.
     */
    public function headers(): Headers
    {
        $company = $this->companyForHeaders ?? ($this->company ?? null);

        if (!$company instanceof Company) {
            return new Headers();
        }

        $unsubscribeUrl = EmailService::getUnsubscribeUrl($company);

        return new Headers(
            text: [
                'List-Unsubscribe' => "<$unsubscribeUrl>",
                'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
            ]
        );
    }

    /**
     * Get the middleware that the job should pass through.
     *
     * @return array
     */
    public function middleware()
    {
        $company = $this->companyForHeaders ?? ($this->company ?? null);

        if ($company instanceof Company) {
            // Check sending permissions (default to 'system', individual mailables can override if needed)
            // But checking 'system' allows all critical emails unless globally unsubscribed.
            // If specific types apply (e.g. 'marketing'), child classes should define that.
            return [new CheckEmailSubscription($company)];
        }

        return [];
    }
}
