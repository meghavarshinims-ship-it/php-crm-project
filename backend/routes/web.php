<?php

use App\Mail\CompanyRegistrationWelcomeMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;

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
});