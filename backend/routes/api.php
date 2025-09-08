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
use App\Http\Controllers\Api\CheckEmailController;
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
use App\Http\Controllers\Api\EmailTemplatePartController;
use App\Http\Controllers\Api\UpdateEmployeeOpportunitySettingsController;

Route::get('/test', function (Request $request) {
    return response()->json([
        'success' => true,
        'message' => 'API works',
    ]);
});

Route::prefix('v1')->group(function () {

    // Company registration
    Route::post('/companies/register', [CompanyController::class, 'register']);
    Route::get('/companies/check-identifier/{identifier}', [CompanyController::class, 'checkIdentifier']);

    // Authentication
    Route::post('/auth/login', [AuthController::class, 'login'])->name('login');

    // Protected routes
    Route::middleware('auth:sanctum')->group(function () {
        
        // Auth routes (no specific permissions needed)
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout-all', [AuthController::class, 'logoutAll']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/refresh-token', [AuthController::class, 'refreshToken']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);

        // Common Routes (accessible to all authenticated users)
        Route::controller(CommonController::class)->group(function () {
            Route::get('/countries', 'getCountries');
            Route::get('/states/{country_id}', 'getStates');
            Route::get('/cities/{state_id}', 'getCities');
            Route::get('/price-ranges', 'getPriceRanges');
            Route::get('/realtors', 'getRealtors');
            Route::get('/plan-styles', 'getPlanStyles');
            Route::get('/home-styles', 'getHomeStyles');
            Route::get('/social-references', 'getSocialReferences');
            Route::get('/collection-types', 'getCollectionTypeForCommunityFiles');
            Route::get('/relationships', 'getRelationships');
            Route::get('/priorities', 'getPriorities');
            Route::middleware('permission:master_data.edit')->post('/realtors', 'saveRealtors');
        });

        // Employees Module
        Route::middleware('permission:employees.view')->group(function () {
            Route::get('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'index']);
            Route::get('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'show']);
        });
        Route::middleware('permission:employees.create')->post('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'store']);
        Route::middleware('permission:employees.edit')->put('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'update']);
        Route::middleware('permission:employees.delete')->delete('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'destroy']);
        Route::middleware('permission:employees.terminate')->put('/employees/{id}/terminate', [\App\Http\Controllers\Api\EmployeeController::class, 'terminate']);

        // Calendar Module
        Route::middleware('permission:calendar.view')->group(function () {
            Route::get('/calendars', [CalendarController::class, 'index']);
            Route::get('/calendars/{id}', [CalendarController::class, 'show']);
        });
        Route::middleware('permission:calendar.create')->post('/calendars', [CalendarController::class, 'store']);
        Route::middleware('permission:calendar.edit')->put('/calendars/{id}', [CalendarController::class, 'update']);
        Route::middleware('permission:calendar.delete')->delete('/calendars/{id}', [CalendarController::class, 'destroy']);

        // Contacts Module
        Route::middleware('permission:contacts.view')->group(function () {
            Route::get('/contacts', [ContactsController::class, 'index']);
            Route::get('/contacts/{id}', [ContactsController::class, 'show']);
            Route::get("activities/{contact}", AuditsController::class);
            Route::get("message-logs/{contact}", [MessageLogsController::class, "getMessageLogs"]);
            Route::get("message-logs/{contact}/stats", [MessageLogsController::class, "getMessageStats"]);
        });
        
        Route::middleware('permission:contacts.create')->group(function () {
            Route::post('/contacts', [ContactsController::class, 'store']);
        });
        
        Route::middleware('permission:contacts.edit')->group(function () {
            Route::put('/contacts/{id}', [ContactsController::class, 'update']);
            Route::post("contacts-tags", [ContactTagsController::class, "updateContactTags"]);
            Route::post("remove-contacts-tags", [ContactTagsController::class, "removeContactTags"]);
            Route::post("contacts-status", [ContactsController::class, "updateContactsStatus"]);
            Route::post("contact-profile-picture/{contact}", [ContactsController::class, "updateProfilePicture"]);
            Route::post("contact-documents/{contact}", [ContactDocumentsController::class, "addDocuments"]);
            Route::delete("contact-documents/{contact}", [ContactDocumentsController::class, "removeDocuments"]);
        });
        
        Route::middleware('permission:contacts.delete')->group(function () {
            Route::post("delete-contacts", [ContactsController::class, "deleteContacts"]);
        });
        
        Route::middleware('permission:contacts.import')->group(function () {
            Route::post('import-contacts', [ContactImportController::class, 'import']);
            Route::get('download-contact-demo', [ContactImportController::class, 'downloadDemo']);
        });
        
        Route::middleware('permission:contacts.export')->group(function () {
            Route::post("export-contacts", ContactsExportController::class);
        });
        
        Route::middleware('permission:contacts.send_messages')->group(function () {
            Route::post("message-log", [MessageLogsController::class, "send"]);
            Route::delete("message-logs/{messageLog}", [MessageLogsController::class, "deleteMessageLog"]);
            Route::patch("message-logs/{messageLog}/read", [MessageLogsController::class, "markAsRead"]);
            Route::patch("message-logs/mark-read", [MessageLogsController::class, "markMultipleAsRead"]);
        });
        
        Route::middleware('permission:contacts.make_calls')->group(function () {
            Route::prefix('calls')->group(function () {
                Route::get('/', [CallController::class, 'getCalls']);
                Route::post('/make', [CallController::class, 'makeCall'])->middleware('throttle:10,1');
                Route::get('/{call}/recording', [CallController::class, 'getRecording']);
                Route::delete('/{call}', [CallController::class, 'deleteCallLog']);
                Route::get('/{contact}/stats', [CallController::class, 'getCallStats']);
            });
        });

        // Opportunities Module
        Route::middleware('permission:opportunities.view')->group(function () {
            Route::get('/opportunities', [OpportunityController::class, 'index']);
            Route::get('/opportunities/{id}', [OpportunityController::class, 'show']);
            Route::get("opportunity-stages", [OpportunityStageController::class, 'index']);
            Route::get("opportunity-statuses", [OpportunityStatusController::class, 'index']);
        });
        
        Route::middleware('permission:opportunities.create')->group(function () {
            Route::post('/opportunities', [OpportunityController::class, 'store']);
            Route::post("opportunity-statuses", [OpportunityStatusController::class, 'store']);
        });
        
        Route::middleware('permission:opportunities.edit')->group(function () {
            Route::put('/opportunities/{id}', [OpportunityController::class, 'update']);
            Route::post('/opportunities-reorder', [OpportunityController::class, 'reorderOpportunities']);
            Route::put("opportunity-statuses/{id}", [OpportunityStatusController::class, 'update']);
            Route::delete("opportunity-attachments/{opportunity}", [OpportunityAttachmentsController::class, "removeAttachments"]);
        });
        
        Route::middleware('permission:opportunities.delete')->group(function () {
            Route::delete('/opportunities/{id}', [OpportunityController::class, 'destroy']);
            Route::delete("opportunity-statuses/{id}", [OpportunityStatusController::class, 'destroy']);
        });
        
        Route::middleware('permission:opportunities.import')->group(function () {
            Route::post('import-opportunities', [OpportunityImportController::class, 'import']);
            Route::get('download-opportunity-demo', [OpportunityImportController::class, 'downloadDemo']);
        });
        
        Route::middleware('permission:opportunities.export')->group(function () {
            Route::post("export-opportunities", OpportunititesExportController::class);
        });

        // Sites/Communities Module
        Route::middleware('permission:sites.view')->group(function () {
            Route::get('/communities', [CommunityController::class, 'index']);
            Route::get('/communities/{id}', [CommunityController::class, 'show']);
            Route::get('/community-types', [CommunityTypeController::class, 'index']);
        });
        
        Route::middleware('permission:sites.create')->group(function () {
            Route::post('/communities', [CommunityController::class, 'store']);
            Route::post('/community-types', [CommunityTypeController::class, 'store']);
        });
        
        Route::middleware('permission:sites.edit')->group(function () {
            Route::put('/communities/{id}', [CommunityController::class, 'update']);
            Route::post("community-files/{community}", [CommunityController::class, "updateCommunityFiles"]);
            Route::put('/community-types/{id}', [CommunityTypeController::class, 'update']);
        });
        
        Route::middleware('permission:sites.delete')->group(function () {
            Route::delete('/communities/{id}', [CommunityController::class, 'destroy']);
            Route::delete('/community-types/{id}', [CommunityTypeController::class, 'destroy']);
        });
        
        Route::middleware('permission:sites.export')->group(function () {
            Route::post("export-communities", CommunityExportController::class);
        });

        // Email Marketing Module
        Route::middleware('permission:email_marketing.view')->group(function () {
            Route::get('/email-marketing/statistics', [EmailMarketingController::class, 'getStatistics']);
            Route::get('/email-campaigns', [EmailCampaignController::class, 'index']);
            Route::get('/email-campaigns/{id}', [EmailCampaignController::class, 'show']);
        });
        
        Route::middleware('permission:email_marketing.create')->group(function () {
            Route::post('/email-campaigns', [EmailCampaignController::class, 'store']);
        });
        
        Route::middleware('permission:email_marketing.edit')->group(function () {
            Route::put('/email-campaigns/{id}', [EmailCampaignController::class, 'update']);
        });
        
        Route::middleware('permission:email_marketing.delete')->group(function () {
            Route::delete('/email-campaigns/{id}', [EmailCampaignController::class, 'destroy']);
        });
        
        Route::middleware('permission:email_marketing.send')->group(function () {
            Route::post('/email-campaigns/{emailCampaign}/send', [EmailCampaignController::class, 'send']);
        });
        
        Route::middleware('permission:email_marketing.templates')->group(function () {
            Route::apiResource('email-template-parts', EmailTemplatePartController::class);
            Route::post('/email-template-parts/{emailTemplatePart}/preview', [EmailTemplatePartController::class, 'preview']);
            Route::get('/email-templates/headers-and-footers', [EmailTemplateController::class, 'getHeadersAndFooters']);
            Route::apiResource('email-templates', EmailTemplateController::class);
            Route::post('/email-templates/{emailTemplate}/preview', [EmailTemplateController::class, 'preview']);
            Route::get('/email-templates-categories', [EmailTemplateController::class, 'getCategories']);
        });

        // Tasks Module
        Route::middleware('permission:tasks.view')->group(function () {
            Route::get('/tasks', [TasksController::class, 'index']);
            Route::get('/tasks/{id}', [TasksController::class, 'show']);
        });
        Route::middleware('permission:tasks.create')->post('/tasks', [TasksController::class, 'store']);
        Route::middleware('permission:tasks.edit')->put('/tasks/{id}', [TasksController::class, 'update']);
        Route::middleware('permission:tasks.delete')->delete('/tasks/{id}', [TasksController::class, 'destroy']);

        // Notes Module
        Route::middleware('permission:notes.view')->group(function () {
            Route::get('/notes', [NotesController::class, 'index']);
            Route::get('/notes/{id}', [NotesController::class, 'show']);
        });
        Route::middleware('permission:notes.create')->post('/notes', [NotesController::class, 'store']);
        Route::middleware('permission:notes.edit')->put('/notes/{id}', [NotesController::class, 'update']);
        Route::middleware('permission:notes.delete')->delete('/notes/{id}', [NotesController::class, 'destroy']);

        // Appointments Module
        Route::middleware('permission:appointments.view')->group(function () {
            Route::get('/appointments', [AppointmentController::class, 'index']);
            Route::get('/appointments/{id}', [AppointmentController::class, 'show']);
        });
        Route::middleware('permission:appointments.create')->post('/appointments', [AppointmentController::class, 'store']);
        Route::middleware('permission:appointments.edit')->put('/appointments/{id}', [AppointmentController::class, 'update']);
        Route::middleware('permission:appointments.delete')->delete('/appointments/{id}', [AppointmentController::class, 'destroy']);

        // Settings & Profile
        Route::middleware('permission:settings.employee_profile')->group(function () {
            Route::get("employee-profile", [EmployeeProfileController::class, "getEmployeeProfile"]);
            Route::post("employee-profile", [EmployeeProfileController::class, "updateEmployeeProfile"]);
            Route::post("employee-opportunity-settings", UpdateEmployeeOpportunitySettingsController::class);
        });
        
        Route::middleware('permission:settings.business_profile')->group(function () {
            Route::get("business-profile", [BusinessProfileController::class, "getBusinessProfile"]);
            Route::post("business-profile", [BusinessProfileController::class, "updateBusinessProfile"]);
            Route::post("business-logo", [BusinessProfileController::class, "uploadBusinessLogo"]);
        });

        // Master Data (requires master_data.view permission)
        Route::middleware('permission:master_data.view')->group(function () {
            Route::apiResource("tags", TagsController::class);
            Route::apiResource("regions", RegionController::class);
            Route::apiResource("statuses", StatusController::class);
            Route::apiResource("model-homes", ModelHomeController::class);
            Route::apiResource("product-type-categories", ProductTypeCategoryController::class);
            Route::apiResource("home-designs", HomeDeisgnController::class);
            Route::apiResource("piplines", PiplineController::class);
            Route::apiResource("languages", LanguageController::class);
            Route::apiResource("business-types", BusinessTypeController::class);
            Route::apiResource("business-industries", BusinessIndustryController::class);
            Route::apiResource("business-regions", BusinessRegionController::class);
            Route::apiResource("business-registration-types", BusinessRegistrationTypeController::class);
            Route::apiResource("timezones", TimezoneController::class);
            Route::apiResource("home-requirements", HomeRequirementController::class);
            Route::apiResource("industry-types", IndustryTypeController::class);
            Route::apiResource("industries", IndustryController::class);
            Route::apiResource("interested", InterestedController::class);
            Route::apiResource("follow-ups", FollowUpController::class);
        });

        // Email logs (contacts permission required)
        Route::middleware('permission:contacts.view')->group(function () {
            Route::apiResource("email-logs", EmailLogController::class);
            Route::post("check-email", CheckEmailController::class);
        });

        // Webhook callbacks (no permission required - external systems)
        Route::post("twilio/webhook", [MessageLogsController::class, "receiveIncoming"])->name("twilio.callback");
        Route::post('/calls/status', [CallController::class, 'callStatus'])->name('twilio.call-status');
        Route::post('/calls/voice-response', [CallController::class, 'voiceResponse'])->name('twilio.voice-response');
        Route::post('/calls/recording-callback', [CallController::class, 'recordingCallback'])->name('twilio.recording-callback');
    });
});

// External webhooks (no authentication required)
Route::get('/webhooks/whatsapp', [App\Http\Controllers\Api\WhatsAppWebhookController::class, 'verify']);
Route::post('/webhooks/whatsapp', [App\Http\Controllers\Api\WhatsAppWebhookController::class, 'handleWebhook']);

// Handle preflight requests
Route::options('{any}', function () {
    return response()->json([], 200);
})->where('any', '.*');