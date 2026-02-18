<?php

use App\Mail\CompanyRegistrationWelcomeMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use App\Models\Invoice;
use App\Models\Company;
use App\Models\StripePayment;
use App\Services\BillingService;
use App\Http\Controllers\Api\BillingController;
use App\Http\Controllers\Api\AttachmentController;

use App\Http\Controllers\UnsubscribeController;

Route::get('/unsubscribe/{token}', [UnsubscribeController::class, 'unsubscribe'])->name('unsubscribe.confirm');
Route::get('/email-preferences/{token}', [UnsubscribeController::class, 'preferences'])->name('email.preferences');
Route::post('/email-preferences/{token}', [UnsubscribeController::class, 'updatePreferences'])->name('email.preferences.update');

Route::get('/', function () {
    return view('welcome');
});

Route::get('/testemail', function () {

   // $company = App\Models\Company::first();
   // $user = App\Models\User::first();

    // return new CompanyRegistrationWelcomeMail(
    //             $company,
    //             $user
    // );

    // $email = Mail::to('nirmalgoswami247@gmail.com')->send(new CompanyRegistrationWelcomeMail(
    //             $company,
    //             $user,
    //         ));



});
Route::get('/php-test', function () {
    return [
        'upload_max_filesize' => ini_get('upload_max_filesize'),
        'post_max_size' => ini_get('post_max_size'),
        'memory_limit' => ini_get('memory_limit'),
        'loaded_ini_file'     => php_ini_loaded_file(),
        'additional_ini_files'=> php_ini_scanned_files(),
    ];
});

Route::get('/download-crm-file/{file}', function ($file) {

    $path = storage_path("app/crm-attachments/" . $file);

    if (!file_exists($path)) {
        abort(404);
    }

    return response()->download($path);

})->name('crm.file.download')->middleware('signed');

// Export Contact Download From email
//----------------------------------
Route::get('/download-failed-contacts/{filename}', function ($filename) {
    $path = storage_path('app/public/' . $filename);

    if (!file_exists($path)) {
        abort(404);
    }

    return response()->download($path);
});

// Export Employee Download From email
//----------------------------------
Route::get('/download-failed-employees/{filename}', function ($filename) {
    $path = storage_path('app/public/' . $filename);

    if (!file_exists($path)) {
        abort(404);
    }

    return response()->download($path);
});

// Export Opportunity Download From email
//----------------------------------
Route::get('/download-failed-opportunities/{filename}', function ($filename) {
    $path = storage_path('app/public/' . $filename);

    if (!file_exists($path)) {
        abort(404);
    }

    return response()->download($path);
});
Route::middleware([\App\Http\Middleware\IdentifyTenant::class])->group(function () {
    // Email tracking
    Route::get('/email/track/open/{recipient}', function ($recipientId) {
        try {
            $recipient = \App\Models\Tenant\EmailCampaignRecipient::find($recipientId);
            if ($recipient) {
                // Track the email open
                app(\App\Services\EmailService::class)->trackEmailOpen($recipient);
                \Log::info("Email opened for recipient: {$recipientId}");
            } else {
                \Log::warning("Recipient not found: {$recipientId}");
            }
        } catch (\Exception $e) {
            \Log::error("Error tracking email open: " . $e->getMessage());
        }
        
        // Return 1x1 transparent PNG
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAoMBgA1q6nEAAAAASUVORK5CYII=');
        return response($png, 200)
            ->header('Content-Type', 'image/png')
            ->header('Cache-Control', 'no-cache, no-store, must-revalidate');
    })->name('email.track.open');

    Route::get('/email/track/click/{recipient}', function ($recipientId, Request $request) {
        try {
            $originalUrl = $request->query('url');
            
            if (!$originalUrl) {
                return response()->json(['message' => 'Missing URL parameter'], 400);
            }
            
            $recipient = \App\Models\Tenant\EmailCampaignRecipient::find($recipientId);
            if ($recipient) {
                // Track the click
                app(\App\Services\EmailService::class)->trackEmailClick($recipient, $originalUrl);
                \Log::info("Email clicked for recipient: {$recipientId}, URL: {$originalUrl}");
            } else {
                \Log::warning("Recipient not found: {$recipientId}");
            }
            
            // Redirect to original URL
            return redirect()->away($originalUrl);
            
        } catch (\Exception $e) {
            \Log::error("Error tracking email click: " . $e->getMessage());
            return redirect()->away($request->query('url', 'https://google.com'));
        }
    })->name('email.track.click');

    Route::get('/email/track/delivery/{recipient}', function ($recipientId) {
        $recipient = \App\Models\Tenant\EmailCampaignRecipient::find($recipientId);
        if ($recipient) {
            app(\App\Services\EmailService::class)->trackEmailDelivery($recipient);
            return response()->json(['message' => 'Email delivery tracked successfully']);
        }
        return response()->json(['message' => 'Recipient not found'], 404);
    })->name('email.track.delivery');

    Route::get('/email/track/bounce/{recipient}', function ($recipientId) {
        $recipient = \App\Models\Tenant\EmailCampaignRecipient::find($recipientId);
        if ($recipient) {
            app(\App\Services\EmailService::class)->trackEmailBounce($recipient);
            return response()->json(['message' => 'Email bounce tracked successfully']);
        }
        return response()->json(['message' => 'Recipient not found'], 404);
    })->name('email.track.bounce');

    Route::get('/email/unsubscribe/{recipient}', function ($recipientId) {
        $recipient = \App\Models\Tenant\EmailCampaignRecipient::find($recipientId);
        
        if ($recipient) {
            app(\App\Services\EmailService::class)->trackEmailUnsubscribe($recipient);
            return view('emails.unsubscribed');
        }
        return abort(404);
    })->name('email.unsubscribe');

    // SendGrid webhook
    Route::post('/sendgrid/webhook', function (Request $request) {
        app(\App\Services\EmailService::class)->handleWebhook($request->all());
        return response()->json(['message' => 'Webhook processed']);
    });

    // Gmail webhook
    Route::post('/webhooks/gmail', [App\Http\Controllers\Api\GmailWebhookController::class, 'handleGmailWebhook']);

    // SendGrid inbound parse webhook
    Route::post('/webhooks/sendgrid/inbound', [App\Http\Controllers\Api\SendGridWebhookController::class, 'handleInboundEmail']);


// Test Stripe installation
// Test Stripe installation
Route::get('/test-stripe-install', function () {
    try {
        if (class_exists('Stripe\Stripe')) {
            $version = \Stripe\Stripe::VERSION;
            return "✅ Stripe PHP SDK v{$version} is installed and working!";
        } else {
            return '❌ Stripe PHP SDK is NOT installed.';
        }
    } catch (\Exception $e) {
        return '❌ Error: ' . $e->getMessage();
    }
});

// Test invoice email with Stripe payment link
Route::get('/test-invoice-email', function () {
    try {
        // Get first unpaid invoice or create one for testing
        $invoice = \App\Models\Invoice::with('company')
            ->whereIn('status', ['unpaid', 'partially_paid'])
            ->first();

        if (!$invoice) {
            // Create a test invoice if none exists
            $company = \App\Models\Company::first();
            if (!$company) {
                return '❌ No company found! Please create a company first.';
            }

            $invoice = \App\Models\Invoice::create([
                'company_id' => $company->id,
                'total_amount' => 150.00,
                'paid_amount' => 0.00,
                'created_date' => now()->toDateString(),
                'due_date' => now()->addDays(15)->toDateString(),
                'due_days' => 15,
                'status' => 'unpaid',
                'tax_percentage' => 10.00,
                'billing_frequency' => 'monthly',
                'billing_type' => 'flat',
                'invoice_notes' => 'Test invoice for email testing',
            ]);
            
            $invoice->load('company');
        }

        $billingService = app(\App\Services\BillingService::class);
        
        // Use reflection to call private method
        $reflection = new \ReflectionClass($billingService);
        $method = $reflection->getMethod('sendInvoiceMail');
        $method->setAccessible(true);
        
        $data = [
            'billing_due_days' => $invoice->due_days,
            'invoice_notes' => $invoice->invoice_notes
        ];
        
        $method->invoke($billingService, $invoice, $invoice->company, $data);
        
        return '✅ Invoice email sent successfully to: meghavarshini@skadits.com for Invoice #' . $invoice->id . 
               ' - Check your email and Laravel logs! Stripe payment link should be included.';

    } catch (\Exception $e) {
        return '❌ Error: ' . $e->getMessage();
    }
});

// Test Stripe payment link generation
Route::get('/test-stripe-link', function () {
    try {
        $invoice = \App\Models\Invoice::with('company')
            ->whereIn('status', ['unpaid', 'partially_paid'])
            ->first();

        if (!$invoice) {
            return '❌ No unpaid invoices found! Run /test-invoice-email first to create one.';
        }

        $billingService = app(\App\Services\BillingService::class);
        $result = $billingService->processStripeCheckout($invoice->id);
        
        \Log::info("Redirecting to Stripe checkout for invoice #{$invoice->id}");
        return redirect($result['checkout_url']);

    } catch (\Exception $e) {
        return '❌ Stripe Error: ' . $e->getMessage();
    }
});

// ✅ TEST Payment Success API (with email)
Route::get('/test-payment-success/{invoiceId}', [BillingController::class, 'testPaymentSuccess']);

// ✅ TEST Payment Email API
Route::get('/test-payment-email/{invoiceId?}', [BillingController::class, 'testPaymentEmailAdvanced']);

// ✅ TEST Payment Verification API
Route::get('/test-payment-verification/{invoiceId}', [BillingController::class, 'getPaymentVerification']);

// ✅ Handle actual payment success
Route::get('/billings/payment/success', [BillingController::class, 'handlePaymentSuccess']);

Route::get('/attachment/download/{token}', [AttachmentController::class, 'download'])
    ->name('attachment.download');

});