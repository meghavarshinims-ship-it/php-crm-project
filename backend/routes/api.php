<?php

use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuditsController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BusinessIndustryController;
use App\Http\Controllers\Api\BusinessProfileController;
use App\Http\Controllers\Api\BusinessRegionController;
use App\Http\Controllers\Api\BusinessRegistrationTypeController;
use App\Http\Controllers\Api\BusinessTypeController;
use App\Http\Controllers\Api\CalendarController;
use App\Http\Controllers\Api\CallController;
use App\Http\Controllers\Api\CommonController;
use App\Http\Controllers\API\CommunityController;
use App\Http\Controllers\Api\CommunityExportController;
use App\Http\Controllers\Api\CommunityTypeController;
use App\Http\Controllers\Api\ContactDocumentsController;
use App\Http\Controllers\Api\ContactImportController;
use App\Http\Controllers\Api\ContactsController;
use App\Http\Controllers\Api\ContactsExportController;
use App\Http\Controllers\Api\ContactTagsController;
use App\Http\Controllers\Api\EmailLogController;
use App\Http\Controllers\Api\EmployeeProfileController;
use App\Http\Controllers\Api\HomeDeisgnController;
use App\Http\Controllers\Api\HomeRequirementController;
use App\Http\Controllers\Api\IndustryController;
use App\Http\Controllers\Api\IndustryTypeController;
use App\Http\Controllers\Api\InterestedController;
use App\Http\Controllers\Api\FollowUpController;
use App\Http\Controllers\Api\LanguageController;
use App\Http\Controllers\Api\MessageLogsController;
use App\Http\Controllers\Api\ModelHomeController;
use App\Http\Controllers\Api\NotesController;
use App\Http\Controllers\Api\OpportunititesExportController;
use App\Http\Controllers\Api\OpportunityAttachmentsController;
use App\Http\Controllers\Api\OpportunityController;
use App\Http\Controllers\Api\OpportunityImportController;
use App\Http\Controllers\Api\OpportunityStageController;
use App\Http\Controllers\Api\OpportunityStatusController;
use App\Http\Controllers\Api\PiplineController;
use App\Http\Controllers\Api\ProductTypeCategoryController;
use App\Http\Controllers\Api\RegionController;
use App\Http\Controllers\Api\StatusController;
use App\Http\Controllers\Api\TagsController;
use App\Http\Controllers\Api\TasksController;
use App\Http\Controllers\Api\TimezoneController;
use App\Http\Controllers\Api\EmailCampaignController;
use App\Http\Controllers\Api\EmailMarketingController;
use App\Http\Controllers\Api\EmailTemplateController;

Route::get('/test', function (Request $request) {
    return response()->json([
        'success' => true,
        'message' => 'API works',

    ]);
});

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

Route::prefix('v1')->group(function () {

    // Company registration
    Route::post('/companies/register', [CompanyController::class, 'register']);
    Route::get('/companies/check-identifier/{identifier}', [CompanyController::class, 'checkIdentifier']);

    // Authentication
    Route::post('/auth/login', [AuthController::class, 'login'])->name('login');
    //Route::post('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'test']);

    

    // after login
    Route::middleware('auth:sanctum')->group(function () {
        // Auth routes
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout-all', [AuthController::class, 'logoutAll']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/refresh-token', [AuthController::class, 'refreshToken']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);

        // Employees Routes
        Route::get('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'index']);
        Route::post('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'store']);
        Route::get('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'show']);
        Route::put('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'update']);
        Route::delete('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'destroy']);
        Route::put('/employees/{id}/terminate', [\App\Http\Controllers\Api\EmployeeController::class, 'terminate']);

        //Contacts Routes
        // Route::get('/contacts', [\App\Http\Controllers\Api\ContactController::class, 'index']);
        // Route::post('/contacts', [\App\Http\Controllers\Api\ContactController::class, 'store']);
        // Route::put('/contacts/{id}', [\App\Http\Controllers\Api\ContactController::class, 'update']);
        // Route::delete('/contacts/{id}', [\App\Http\Controllers\Api\ContactController::class, 'destroy']);
        // Route::get('/contacts/{id}', [\App\Http\Controllers\Api\ContactController::class, 'show']);
        // Route::post('contacts/{contact}/attachments', [\App\Http\Controllers\Api\ContactController::class, 'addAttachment']);
        // Route::delete('contact-attachments/{attachment}', [\App\Http\Controllers\Api\ContactController::class, 'deleteAttachment']);
        // Route::post('contacts/{contact}/tasks', [\App\Http\Controllers\Api\ContactController::class, 'createTask']);
        // Route::put('contact-tasks/{task}', [\App\Http\Controllers\Api\ContactController::class, 'updateTask']);
        // Route::delete('contact-tasks/{task}', [\App\Http\Controllers\Api\ContactController::class, 'deleteTask']);
        // Route::post('contact-tasks/{task}/complete', [\App\Http\Controllers\Api\ContactController::class, 'markTaskCompleted']);
        // Route::post('contacts/{contact}/send-sms', [\App\Http\Controllers\Api\ContactController::class, 'sendSms']);

        // Common Routes
        //----------------------------------
        Route::controller(CommonController::class)->group(function () {

            // Get Countries
            //----------------------------------
            Route::get('/countries', 'getCountries');

            // Get States
            //----------------------------------
            Route::get('/states/{country_id}', 'getStates');

            // Get Cities
            //----------------------------------
            Route::get('/cities/{state_id}', 'getCities');

            // Get Price Ranges
            //----------------------------------
            Route::get('/price-ranges', 'getPriceRanges');

            // Get Realtors
            //----------------------------------
            Route::get('/realtors', 'getRealtors');

            // Get Community plan styles
            //----------------------------------
            Route::get('/plan-styles', 'getPlanStyles');

            // Get Contact home styles
            //----------------------------------
            Route::get('/home-styles', 'getHomeStyles');

            // Get Contact Social References
            //----------------------------------
            Route::get('/social-references', 'getSocialReferences');

            // Get Community plan styles
            //----------------------------------
            Route::get('/collection-types', 'getCollectionTypeForCommunityFiles');

            // Get Relationships for secondary contacts
            //----------------------------------
            Route::get('/relationships', 'getRelationships');

            // Get Priorities for contacts
            //----------------------------------
            Route::get('/priorities', 'getPriorities');

            // Save Realtors
            //----------------------------------
            Route::post('/realtors', 'saveRealtors');
        });

        // Audit Logs
        //----------------------------------
        Route::get("activities/{contact}", AuditsController::class);

        // Send message
        //----------------------------------
        Route::post("message-log", [MessageLogsController::class, "send"]);

        // get message logs
        //----------------------------------
        Route::get("message-logs/{contact}", [MessageLogsController::class, "getMessageLogs"]);

        // Delete message logs
        //----------------------------------
        Route::delete("message-logs/{messageLog}", [MessageLogsController::class, "deleteMessageLog"]);

        // Mark message as read
        Route::patch("message-logs/{messageLog}/read", [MessageLogsController::class, "markAsRead"]);

        // Mark multiple messages as read
        Route::patch("message-logs/mark-read", [MessageLogsController::class, "markMultipleAsRead"]);

        // Get message statistics for a contact
        Route::get("message-logs/{contact}/stats", [MessageLogsController::class, "getMessageStats"]);

        // Twilio Webhook for incoming messages
        Route::post("twilio/webhook", [MessageLogsController::class, "receiveIncoming"])->name("twilio.callback");

        // Tags
        //----------------------------------
        Route::apiResource("tags", TagsController::class);

        // Regions
        //----------------------------------
        Route::apiResource("regions", RegionController::class);

        // Statuses
        //----------------------------------
        Route::apiResource("statuses", StatusController::class);

        // Model Homes
        //----------------------------------
        Route::apiResource("model-homes", ModelHomeController::class);

        // Product Type Categories
        //----------------------------------
        Route::apiResource("product-type-categories", ProductTypeCategoryController::class);

        // Community Types
        //----------------------------------
        Route::apiResource("community-types", CommunityTypeController::class);

        // Communities
        //----------------------------------
        Route::apiResource("communities", CommunityController::class);

        // Update Communities files
        //----------------------------------
        Route::post("community-files/{community}", [CommunityController::class, "updateCommunityFiles"]);

        // Export Communities
        //----------------------------------
        Route::post("export-communities", CommunityExportController::class);

        // Export Contacts
        //----------------------------------
        Route::post("export-contacts", ContactsExportController::class);

        // Download Demo Import File
        //----------------------------------
        Route::get('download-contact-demo', [ContactImportController::class, 'downloadDemo']);

        // Home Designs
        //----------------------------------
        Route::apiResource("home-designs", HomeDeisgnController::class);

        // Import contacts
        //----------------------------------
        Route::post('import-contacts', [ContactImportController::class, 'import']);

        // Piplines
        //----------------------------------
        Route::apiResource("piplines", PiplineController::class);

        // Appointments
        //----------------------------------
        Route::apiResource("appointments", AppointmentController::class);

        // Notes
        //----------------------------------
        Route::apiResource("notes", NotesController::class);

        // Tasks
        //----------------------------------
        Route::apiResource("tasks", TasksController::class);

        // Contacts Routes
        //----------------------------------
        Route::apiResource("contacts", ContactsController::class)->except("destroy");

        // Add Contact Documents
        //----------------------------------
        Route::post("contact-documents/{contact}", [ContactDocumentsController::class, "addDocuments"]);

        // Delete Contact Documents
        //----------------------------------
        Route::delete("contact-documents/{contact}", [ContactDocumentsController::class, "removeDocuments"]);

        // Update Contacts Tags
        //----------------------------------
        Route::post("contacts-tags", [ContactTagsController::class, "updateContactTags"]);

        // Remove Contacts Tags
        //----------------------------------
        Route::post("remove-contacts-tags", [ContactTagsController::class, "removeContactTags"]);

        // Update Contacts Status
        //----------------------------------
        Route::post("contacts-status", [ContactsController::class, "updateContactsStatus"]);

        // Delete Contacts
        //----------------------------------
        Route::post("delete-contacts", [ContactsController::class, "deleteContacts"]);

        // Update Contact Profile picture
        //----------------------------------
        Route::post("contact-profile-picture/{contact}", [ContactsController::class, "updateProfilePicture"]);

        // Calls endpoints
        //----------------------------------
        Route::prefix('calls')->group(function () {
            Route::get('/', [CallController::class, 'getCalls']);
            Route::post('/make', [CallController::class, 'makeCall'])->middleware('throttle:10,1');
            Route::post('/status', [CallController::class, 'callStatus'])->name('twilio.call-status');
            Route::post('/voice-response', [CallController::class, 'voiceResponse'])->name('twilio.voice-response');
            Route::post('/recording-callback', [CallController::class, 'recordingCallback'])->name('twilio.recording-callback');
            Route::get('/{call}/recording', [CallController::class, 'getRecording']);
            Route::delete('/{call}', [CallController::class, 'deleteCallLog']);
            Route::get('/{contact}/stats', [CallController::class, 'getCallStats']);
        });

        // Email endpoints
        //----------------------------------
        Route::apiResource("email-logs", EmailLogController::class);

        // opportunity Stages
        //----------------------------------
        Route::apiResource("opportunity-stages", OpportunityStageController::class)
            ->except(["store", "update"]);

        // opportunity Statuses
        //----------------------------------
        Route::apiResource("opportunity-statuses", OpportunityStatusController::class);

        // Opportunities
        //----------------------------------    
        Route::apiResource("opportunities", OpportunityController::class);

        // Update Opportunity
        //----------------------------------
        // Route::post("opportunities/{opportunity}", [OpportunityController::class, "update"]);

        // Reorder Opportunities
        //----------------------------------
        Route::post('/opportunities-reorder', [OpportunityController::class, 'reorderOpportunities']);

        // Export Opportunities
        //----------------------------------
        Route::post("export-opportunities", OpportunititesExportController::class);

        // Import contacts
        //----------------------------------
        Route::post('import-opportunities', [OpportunityImportController::class, 'import']);

        // Download Opportunity Demo Import File
        //----------------------------------
        Route::get('download-opportunity-demo', [OpportunityImportController::class, 'downloadDemo']);

        // Calendars
        //----------------------------------
        Route::apiResource("calendars", CalendarController::class);

        // Languages
        //----------------------------------
        Route::apiResource("languages", LanguageController::class);

        // Get Employee Profile
        //----------------------------------
        Route::get("employee-profile", [EmployeeProfileController::class, "getEmployeeProfile"]);

        // Update Employee Profile
        //----------------------------------
        Route::post("employee-profile", [EmployeeProfileController::class, "updateEmployeeProfile"]);

        // Business Types
        //----------------------------------
        Route::apiResource("business-types", BusinessTypeController::class);

        // Business Industries
        //----------------------------------
        Route::apiResource("business-industries", BusinessIndustryController::class);

        // Business Regions
        //----------------------------------
        Route::apiResource("business-regions", BusinessRegionController::class);

        // Business Registration Types
        //----------------------------------
        Route::apiResource("business-registration-types", BusinessRegistrationTypeController::class);

        // Timezones
        //----------------------------------
        Route::apiResource("timezones", TimezoneController::class);

        // Get Business Profile
        //----------------------------------
        Route::get("business-profile", [BusinessProfileController::class, "getBusinessProfile"]);

        // Update Business Profile
        //----------------------------------
        Route::post("business-profile", [BusinessProfileController::class, "updateBusinessProfile"]);

        // Update Business Logo
        //----------------------------------
        Route::post("business-logo", [BusinessProfileController::class, "uploadBusinessLogo"]);

        // Home Requirements
        //----------------------------------
        Route::apiResource("home-requirements", HomeRequirementController::class);

        // Industry Types
        //----------------------------------
        Route::apiResource("industry-types", IndustryTypeController::class);

        // Industries
        //----------------------------------
        Route::apiResource("industries", IndustryController::class);

        // Interested
        //----------------------------------
        Route::apiResource("interested", InterestedController::class);

        // Follow Ups
        //----------------------------------
        Route::apiResource("follow-ups", FollowUpController::class);

        // Delete Opportunity Attachments
        //----------------------------------
        Route::delete("opportunity-attachments/{opportunity}", [OpportunityAttachmentsController::class, "removeAttachments"]);

        // Email Marketing Statistics
        Route::get('/email-marketing/statistics', [EmailMarketingController::class, 'getStatistics']);

        // Email Campaigns
        Route::apiResource('email-campaigns', EmailCampaignController::class);
        Route::post('/email-campaigns/{emailCampaign}/send', [EmailCampaignController::class, 'send']);

        // Email Templates  
        Route::apiResource('email-templates', EmailTemplateController::class);
        Route::post('/email-templates/{emailTemplate}/preview', [EmailTemplateController::class, 'preview']);
        Route::get('/email-templates-categories', [EmailTemplateController::class, 'getCategories']);

        Route::get('/email/unsubscribe/{recipient}', function ($recipientId) {
            $recipient = \App\Models\Tenant\EmailCampaignRecipient::find($recipientId);
            if ($recipient) {
                $recipient->update(['status' => 'unsubscribed']);
                return view('email.unsubscribed');
            }
            return abort(404);
        })->name('email.unsubscribe');

        // SendGrid webhook
        Route::post('/sendgrid/webhook', function (Request $request) {
            app(\App\Services\EmailService::class)->handleWebhook($request->all());
            return response()->json(['message' => 'Webhook processed']);
        });
    });
});
// Handle preflight requests
Route::options('{any}', function () {
    return response()->json([], 200);
})->where('any', '.*');
