<?php

use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuditsController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BillingController;
use App\Http\Controllers\Api\BusinessIndustryController;
use App\Http\Controllers\Api\BusinessProfileController;
use App\Http\Controllers\Api\BusinessRegionController;
use App\Http\Controllers\Api\BusinessRegistrationTypeController;
use App\Http\Controllers\Api\BusinessTypeController;
use App\Http\Controllers\Api\CalendarController;
use App\Http\Controllers\Api\CallController;
use App\Http\Controllers\Api\CheckEmailController;
use App\Http\Controllers\Api\CommonController;
use App\Http\Controllers\Api\CommunityController;
use App\Http\Controllers\Api\CommunityExportController;
use App\Http\Controllers\Api\CommunityTypeController;
use App\Http\Controllers\Api\ContactDocumentsController;
use App\Http\Controllers\Api\ContactImportController;
use App\Http\Controllers\Api\ContactsController;
use App\Http\Controllers\Api\ContactUploadController;
use App\Http\Controllers\Api\ContactsExportController;
use App\Http\Controllers\Api\ContactTagsController;
use App\Http\Controllers\Api\EmailLogController;
use App\Http\Controllers\Api\EmployeeProfileController;
use App\Http\Controllers\Api\HomeDeisgnController;
use App\Http\Controllers\Api\HomeDesignExportController;
use App\Http\Controllers\Api\HomeDesignFileController;
use App\Http\Controllers\Api\HomeDesignStoryController;
use App\Http\Controllers\Api\HomeDesignStatusController;
use App\Http\Controllers\Api\HomeRequirementController;
use App\Http\Controllers\Api\IndustryController;
use App\Http\Controllers\Api\IndustryTypeController;
use App\Http\Controllers\Api\InterestedController;
use App\Http\Controllers\Api\FollowUpController;
use App\Http\Controllers\Api\LanguageController;
use App\Http\Controllers\Api\MessageLogsController;
use App\Http\Controllers\Api\NotificationController;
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
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\TimezoneController;
use App\Http\Controllers\Api\EmailCampaignController;
use App\Http\Controllers\Api\EmailMarketingController;
use App\Http\Controllers\Api\EmailMarketingSequenceController;
use App\Http\Controllers\Api\EmailMarketingSettingController;
// use App\Http\Controllers\Api\EmailTemplateController;
use App\Http\Controllers\Api\EmailTemplatePartController;
use App\Http\Controllers\Api\FilesEntryController;
use App\Http\Controllers\Api\GoogleConnectController;
use App\Http\Controllers\Api\MapsIntegrationController;
use App\Http\Controllers\Api\GoogleCalendarController;
use App\Http\Controllers\Api\OutlookCalendarController;
use App\Http\Controllers\Api\ZoomController;
use App\Http\Controllers\Api\GoogleDriveController;
use App\Http\Controllers\Api\DropboxController;
use App\Http\Controllers\Api\UpdateEmployeeOpportunitySettingsController;
use App\Http\Controllers\Api\EmployeesExportController;
use App\Http\Controllers\Api\CalendarAppointmentController;
use App\Http\Controllers\Api\GrammarController;
use App\Http\Controllers\Api\TwilioSetupController;
use App\Http\Controllers\Api\CommunityFileController;
use App\Http\Controllers\Api\LotController;
use App\Http\Controllers\Api\ConstructionTrackingController;
use App\Http\Controllers\Api\PreConstructionScheduleController;
use App\Http\Controllers\Api\LotStatusController;
use App\Http\Controllers\Api\DropdownController;
use App\Http\Controllers\Api\EmployeeImportController;
use App\Http\Controllers\Api\EmployeePasswordController;
use App\Http\Controllers\Api\GotinciteController;
use App\Http\Controllers\Api\NoteAttachmentsController;
use App\Http\Controllers\Api\OutlookController;
use App\Http\Controllers\Api\RolePermissionController;
use App\Http\Controllers\Api\LeadSourceController;
use App\Http\Controllers\Api\TaskAttachmentsController;
use App\Http\Controllers\Api\LotFileController;
use App\Http\Controllers\Api\ModelHomeFileController;
use App\Http\Controllers\Api\LocationController;
use App\Http\Controllers\Api\HomeDesignSeriesController;
use App\Http\Controllers\Api\GalleryCategoryController;
use App\Http\Controllers\Api\LotFileManagmentController;
use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\ResetPasswordController;
use App\Http\Controllers\Api\MailSetupController;
use App\Http\Controllers\Api\NinjaSupportController;
use App\Http\Controllers\EmailTemplatesController;
use App\Http\Controllers\Api\EmailSequenceController;
use App\Http\Controllers\Api\SmsLogController;
use App\Http\Controllers\Api\EmailTemplatesSequenceController;
use App\Http\Controllers\Api\ResellerController;
use App\Http\Controllers\Api\StripeConnectController;
use App\Http\Controllers\Api\Stripe\StripeController;
use App\Http\Controllers\Api\EmailSequencesStepController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\NotificationTriggerController;

use App\Http\Controllers\Api\EmailTemplateFolderController;
use App\Http\Controllers\Api\FacebookController;
use App\Http\Controllers\Api\Shopify\ShopifyController;
use App\Http\Controllers\Api\Report\ReportController;
use App\Http\Controllers\Api\DefaultEmailTemplateController;

use Illuminate\Support\Facades\Artisan;
use App\Http\Controllers\Api\AiMailController;
use App\Http\Controllers\Api\CompanySubDomainLogController;
use App\Http\Controllers\Api\Workspace\WorkspaceIntegrationController;
use App\Http\Controllers\Api\Workspace\EmailCampaignSettingController;
use App\Http\Controllers\Api\Workspace\MailController;
use App\Http\Controllers\Api\ImapSmtpIntegrationController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SavedRouteController;
use App\Http\Controllers\Api\Customfields\CustomFolderController;
use App\Http\Controllers\Api\Customfields\CustomFolderFieldController;
use App\Http\Controllers\Api\Pricing\PlanController;
use App\Http\Controllers\Api\Pricing\TimePeriodController;
use App\Http\Controllers\Api\Pricing\PlanPriceController;
use App\Http\Controllers\Api\Pricing\FeatureSectionController;
use App\Http\Controllers\Api\Pricing\FeatureController;
use App\Http\Controllers\Api\Pricing\PlanFeatureController;



Route::get('/test', function (Request $request) {
    Route::get('/payment/success', [StripeController::class, 'paymentSuccess']);
    Route::get('/payment/cancel', [StripeController::class, 'paymentCancel']);
});


//temporarily add lead-fetch cron in url for testing purpose
Route::get('/fetch-leads', function () {
    Artisan::call('leads:process');
    return 'Fetch leads executed successfully at ' . now();
});


Route::prefix('v1')->group(function () {



    Route::get('company-domain-logo/{subdomain}', [CompanySubDomainLogController::class, 'getBySubDomain']);
    //----------------------------------





    Route::get('/magic-login', [AuthController::class, 'magicLogin'])->name('magic.login');

    Route::post('/forgot-password', [ForgotPasswordController::class, 'sendResetLinkEmail']);
    Route::post('/reset-password', [ResetPasswordController::class, 'reset']);

    Route::post("employee-set-password", [EmployeePasswordController::class, 'reset']);

    Route::get('google-calendar/callback', [GoogleCalendarController::class, 'callback']);
    Route::get('outlook-calendar/callback', [OutlookCalendarController::class, 'callback']);
    Route::get('zoom/callback', [ZoomController::class, 'callback']);
    Route::post('zoom/webhook', [\App\Http\Controllers\Api\ZoomWebhookController::class, 'handle']);
    Route::post('google-calendar/webhook', [\App\Http\Controllers\Api\GoogleCalendarWebhookController::class, 'handle']);
    Route::post('outlook-calendar/webhook', [\App\Http\Controllers\Api\OutlookCalendarWebhookController::class, 'handle']);
    Route::get('slack/callback', [\App\Http\Controllers\Api\SlackMeetingController::class, 'callback']);
    Route::get('dropbox/callback', [DropboxController::class, 'callback']);

    Route::prefix('dropdown')->group(function () {
        Route::get('/communities', [DropdownController::class, 'communities']);
        Route::get('/designs', [DropdownController::class, 'homeDesigns']);
        Route::get('/stories-options', [DropdownController::class, 'storiesOptions']);
        Route::get('/sales-reps', [DropdownController::class, 'salesReps']);
        Route::get('/model-status-options', [DropdownController::class, 'modelStatusOptions']);
        Route::get('/gellary_categories/{type}', [DropdownController::class, 'gellaryCategories']);
    });

    Route::get('/user/location', [LocationController::class, 'getUserLocation']);
    Route::prefix('companies')->group(function () {
        Route::get('/', [CompanyController::class, 'list']);
        Route::post('/create', [CompanyController::class, 'createCompany']); // Create company only
        Route::post('/register', [CompanyController::class, 'register']); // Full registration with tenant
        Route::get('/info/{id}', [CompanyController::class, 'show']);
        Route::post('/update/{id}', [CompanyController::class, 'updateCompany']);
        Route::delete('delete/{id}', [CompanyController::class, 'destroy']);
        Route::get('/check-identifier/{identifier}', [CompanyController::class, 'checkIdentifier']);
        Route::patch('/{id}/status/{status}', [CompanyController::class, 'updateStatus']);
        Route::get('/{id}/contacts', [CompanyController::class, 'getContacts']);
        Route::get('/{id}/login-url', [CompanyController::class, 'getLoginUrl']);
        Route::post('/check-email', [CompanyController::class, 'checkEmail']);
        Route::post('/check-name', [CompanyController::class, 'checkName']);
    });
    // Company registration
    Route::post('/validate-company-registration', [CompanyController::class, 'validateRegistration']);
    Route::get('/companies', [CompanyController::class, 'list']);

    // Email Verification Flow (NEW)
    Route::post('/companies/register-with-verification', [CompanyController::class, 'registerWithEmailVerification']);
    Route::get('/companies/activate-account', [CompanyController::class, 'activateAccount']);
    Route::post('/companies/resend-activation', [CompanyController::class, 'resendActivation']);
    Route::post('/companies/create-workspace', [CompanyController::class, 'createWorkspace']);

    Route::post('/companies/register', [CompanyController::class, 'register']);
    Route::get('/companies/check-identifier/{identifier}', [CompanyController::class, 'checkIdentifier']);
    Route::put('/companies/{status}/{id}', [CompanyController::class, 'updateStatus']);
    Route::delete('/companies/{id}', [CompanyController::class, 'destroy']);
    Route::post('/companies/{id}/block', [CompanyController::class, 'blockCompany']);




    //AI Mail Reply API routes
    Route::prefix('ai')->group(function () {
        Route::post('/email_summary', [AiMailController::class, 'getAiMailSummary']);
    });


    // Authentication
    Route::post('/auth/login', [AuthController::class, 'login'])->name('login');
    Route::post('/it-matrix/login', [\App\Http\Controllers\Api\ItMatrixController::class, 'login']);
    Route::post('/it-matrix/import-matrix', [\App\Http\Controllers\Api\ItMatrixController::class, 'importMatrix']);
    Route::post('/it-matrix/get-fields', [\App\Http\Controllers\Api\ItMatrixController::class, 'getFields']);
    //Route::post('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'test']);


    Route::post('calendar-appointment/book', [CalendarAppointmentController::class, 'store']);

    Route::get('calendars/{custom_url}/appointment-availability-slug', [CalendarController::class, 'appointmentAvailabilitySlug'])
        ->where('custom_url', '.*');
    Route::get('calendars/{calendar}/appointment-availability', [CalendarController::class, 'appointmentAvailability']);
    Route::get('calendars/details', [CalendarController::class, 'getCalendarsDetails']);

    Route::get('/invoice/list', [InvoiceController::class, 'index']);
    Route::get('/invoice/getlist', [InvoiceController::class, 'getlist']);

    Route::post('/invoice/create', [InvoiceController::class, 'store']);
    Route::get('/invoice/{id}', [InvoiceController::class, 'show']);
    Route::put('/invoice/update/{id}', [InvoiceController::class, 'update']);
    Route::delete('/invoice/delete/{id}', [InvoiceController::class, 'destroy']);
    Route::get('/pdf_download/{id?}', [InvoiceController::class, 'pdfDownload']);
    // Basic CRUD
    Route::get('/billings/list', [BillingController::class, 'index']);
    Route::post('/billings/create', [BillingController::class, 'store']);
    Route::get('/billings/{id}', [BillingController::class, 'show']);
    Route::put('/billings/update/{id}', [BillingController::class, 'update']);
    Route::delete('/billings/delete/{id}', [BillingController::class, 'destroy']);
    Route::post('/billings/{billing}/stop-invoice', [BillingController::class, 'stopInvoice']);
    Route::post('/billings/{billing}/resume-invoice', [BillingController::class, 'resumeInvoice']);

    // Form Data
    Route::get('/billings/add/data', [BillingController::class, 'add']);
    Route::get('/billings/{id}/edit/data', [BillingController::class, 'edit']);

    // List Data
    Route::get('/billings/list/all', [BillingController::class, 'list']);

    // Options
    Route::get('/billings/options/frequency', [BillingController::class, 'getBillingFrequencyOptions']);
    Route::get('/billings/options/type', [BillingController::class, 'getBillingTypeOptions']);
    Route::get('/billings/options/months', [BillingController::class, 'getMonths']);

    Route::get('/billing-organizations', [BillingController::class, 'getOrganizations']);
    Route::get('/billing-companies', [BillingController::class, 'getCompanies']);
    Route::get('/billing-resellers', [BillingController::class, 'getResellers']);

    // Tenant Info
    Route::get('/billings/tenant/{tenantId}/employee-count', [BillingController::class, 'getTenantEmployeeCount']);

    // Payment Routes (NEW - for existing invoices)
    Route::post('/invoices/{invoiceId}/payments', [BillingController::class, 'addPaymentToInvoice']);
    Route::get('/invoices/{invoiceId}/payments', [BillingController::class, 'getInvoicePayments']);
    Route::get('/invoices/{invoiceId}', [BillingController::class, 'getInvoiceDetails']);
    Route::post('/invoices/{invoiceId}/stripe-checkout-connect', [BillingController::class, 'createStripeCheckoutWithConnect']);
    Route::post('/invoices/{invoiceId}/stripe-checkout', [BillingController::class, 'createStripeCheckout']);
    // Get invoice details for display
    Route::get('/invoice-details', [BillingController::class, 'fetchInvoiceDetails']);

    // Payment
    Route::get('/billings/checkout/show', [BillingController::class, 'showCheckout']);
    // Send invoice email with payment link
    Route::get('/test-invoice-email/{invoiceId}', [BillingController::class, 'testInvoiceEmail']);

    // Handle payment success (after Stripe checkout)
    Route::post('/stripe/payments', [BillingController::class, 'PaymentUpdate']);
    Route::get('/billings/payment/success', [BillingController::class, 'handlePaymentSuccess'])->name('billing.payment.success');
    Route::get('/remainder/invoice/{id}', [BillingController::class, 'SendInvoiceWithStripe']);

    // Stripe checkout
    Route::get('/billings/checkout/show', [BillingController::class, 'showCheckout']);
    Route::get('/billings/payment/cancel', [BillingController::class, 'handleaymentCancel']);
    Route::get('/billings/payment/test-direct', [BillingController::class, 'testPaymentDirect']);
    //Route::get('/test-invoice-email/{invoiceId?}', [BillingController::class, 'testInvoiceEmailWithStripe']);



    // Invoice
    Route::get('/billings/invoice/{invoiceId}/download', [BillingController::class, 'downloadPdf']);
    Route::post('/billings/invoice/{invoiceId}/send-email', [BillingController::class, 'sendInvoiceEmail']);
    Route::get('/billings/payment/verify', [BillingController::class, 'verifyPayment']);

    // Utility
    Route::get('/billings/ordinal/{number}', [BillingController::class, 'ordinal']);

    // Payment testing routes
    Route::post('/billing/test-payment/{invoiceId}', [BillingController::class, 'testPaymentSuccess']);
    Route::get('/billing/payment-verification/{invoiceId}', [BillingController::class, 'getPaymentVerification']);

    Route::get('resellers/countries', [ResellerController::class, 'getCountries']);
    Route::get('resellers/states/{country_id}', [ResellerController::class, 'getStates']);
    Route::get('resellers/cities/{state_id}', [ResellerController::class, 'getCities']);

    // routes/api.php
    Route::post('resellers/register', [ResellerController::class, 'register']);
    Route::get('resellers/list', [ResellerController::class, 'index']);
    Route::post('resellers/create', [ResellerController::class, 'store']);
    Route::get('resellers/add/form-data', [ResellerController::class, 'add']);
    Route::post('resellers/{id}/upload-logo', [ResellerController::class, 'uploadResellerLogo']);

    //add appointment to google/outlook/other calendar
    Route::get('/calendar/add/{type}/{id}', [CalendarAppointmentController::class, 'getCalendarLinks']);
    Route::get('calendar-appointment/{appointment}', [CalendarAppointmentController::class, 'show']);


    // Routes with ID parameters - use constraints
    Route::get('resellers/{id}', [ResellerController::class, 'show'])->where('id', '[0-9]+');
    Route::put('resellers/update/{id}', [ResellerController::class, 'update'])->where('id', '[0-9]+');
    Route::delete('resellers/delete/{id}', [ResellerController::class, 'destroy'])->where('id', '[0-9]+');
    Route::get('resellers/edit/{id}/form-data', [ResellerController::class, 'edit'])->where('id', '[0-9]+');

    // Categories
    //----------------------------------
    Route::apiResource('categories', CategoryController::class);

    // Pricing System
    //----------------------------------
    Route::apiResource('plans', PlanController::class);
    Route::apiResource('time-periods', TimePeriodController::class);
    Route::apiResource('plan-prices', PlanPriceController::class);
    Route::apiResource('feature-sections', FeatureSectionController::class);
    Route::apiResource('features', FeatureController::class);
    Route::apiResource('plan-features', PlanFeatureController::class);

    // Pricing API Endpoints
    Route::get('pricing', [\App\Http\Controllers\Api\Pricing\PricingController::class, 'index']);
    Route::get('pricing/plan-price', [\App\Http\Controllers\Api\Pricing\PricingController::class, 'planPrice']);
    Route::get('pricing/{id}', [\App\Http\Controllers\Api\Pricing\PricingController::class, 'show']);
    Route::post('pricing/calculate', [\App\Http\Controllers\Api\Pricing\PricingController::class, 'calculatePrice']);

    // after login
    Route::prefix('workspace')->group(function () {
        Route::get('/callback/{type}', [MailController::class, 'callback']);
    });
    // Shopify OAuth Routes (Public - No Authentication Required)
    Route::prefix('shopify')->group(function () {

        Route::get('callback', [ShopifyController::class, 'callback']);


        // Webhook endpoint (must be public, no auth middleware)
        Route::post('webhooks/{identifier?}', [\App\Http\Controllers\Api\Shopify\ShopifyWebhookController::class, 'handle']);
    });

    // Magic session endpoint - must be outside auth:sanctum because the token is used to CREATE the session
    Route::post('/magic-session', [AuthController::class, 'getMagicSessionData']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::prefix('workspace')->group(function () {
            Route::get('/connect/{type}', [MailController::class, 'redirect']);
        });

        Route::prefix('google-calendar')->group(function () {
            Route::get('redirect', [GoogleCalendarController::class, 'redirect']);
            Route::get('status', [GoogleCalendarController::class, 'status']);
            Route::post('disconnect', [GoogleCalendarController::class, 'disconnect']);

            Route::get('connected-accounts', [GoogleCalendarController::class, 'getConnectedAccounts']);
            Route::post('set-default-account', [GoogleCalendarController::class, 'setDefaultAccount']);

            Route::post('create-meeting', [GoogleCalendarController::class, 'createMeeting']);
            Route::post('create-meeting-advanced', [GoogleCalendarController::class, 'createMeetingAdvanced']);

            Route::get('calendars', [GoogleCalendarController::class, 'listCalendars']);
            Route::get('events', [GoogleCalendarController::class, 'listEvents']);
        });

        Route::prefix('outlook-calendar')->group(function () {
            Route::get('redirect', [OutlookCalendarController::class, 'redirect']);
            Route::get('status', [OutlookCalendarController::class, 'status']);
            Route::post('disconnect', [OutlookCalendarController::class, 'disconnect']);

            Route::get('connected-accounts', [OutlookCalendarController::class, 'getConnectedAccounts']);
            Route::post('set-default-account', [OutlookCalendarController::class, 'setDefaultAccount']);

            Route::post('create-meeting', [OutlookCalendarController::class, 'createMeeting']);
            Route::patch('update-meeting/{meetingId}', [OutlookCalendarController::class, 'updateMeeting']);
            Route::delete('delete-meeting/{meetingId}', [OutlookCalendarController::class, 'deleteMeeting']);
        });

        Route::prefix('slack')->group(function () {
            Route::get('redirect', [\App\Http\Controllers\Api\SlackMeetingController::class, 'redirect']);
            Route::get('status', [\App\Http\Controllers\Api\SlackMeetingController::class, 'status']);
            Route::post('disconnect', [\App\Http\Controllers\Api\SlackMeetingController::class, 'disconnect']);

            Route::get('connected-accounts', [\App\Http\Controllers\Api\SlackMeetingController::class, 'getConnectedAccounts']);
            Route::post('set-default-account', [\App\Http\Controllers\Api\SlackMeetingController::class, 'setDefaultAccount']);

            Route::post('create-meeting', [\App\Http\Controllers\Api\SlackMeetingController::class, 'createMeeting']);
        });

        Route::prefix('zoom')->group(function () {
            Route::get('redirect', [ZoomController::class, 'redirect']);
            Route::get('status', [ZoomController::class, 'status']);
            Route::post('disconnect', [ZoomController::class, 'disconnect']);

            Route::get('connected-accounts', [ZoomController::class, 'getConnectedAccounts']);
            Route::post('set-default-account', [ZoomController::class, 'setDefaultAccount']);

            Route::post('create-meeting', [ZoomController::class, 'createMeeting']);
            Route::patch('update-meeting/{meetingId}', [ZoomController::class, 'updateMeeting']);
            Route::delete('delete-meeting/{meetingId}', [ZoomController::class, 'deleteMeeting']);
        });


        Route::get('get-opportunities', [OpportunityController::class, 'opportunity_data']);
        Route::get('pipeline/{pipeline_id}/stage-timeline', [\App\Http\Controllers\Api\PipelineStageTimelineController::class, 'getTimeline']);
        Route::get('pipeline/{pipeline_id}/stage-summary', [\App\Http\Controllers\Api\PipelineStageTimelineController::class, 'getSummary']);
        Route::prefix('whatapp-sequences')->group(function () {
            Route::post('/{id}', [EmailSequenceController::class, 'whatapp']);
        });
        Route::prefix('custom-folders')->group(function () {
            Route::get('/all', [CustomFolderController::class, 'indexByType']);
            Route::get('/types', [CustomFolderController::class, 'getTypes']);
            Route::post('/restore/{id}', [CustomFolderController::class, 'restore']);
            Route::put('/bulk-update', [CustomFolderController::class, 'bulkUpdate']);
            Route::delete('/bulk-delete', [CustomFolderController::class, 'bulkDelete']);
            Route::patch('/bulk-restore', [CustomFolderController::class, 'bulkRestore']);
            Route::get('/trashed', [CustomFolderController::class, 'onlyDeleted']);
            Route::get('/home-types', [CustomFolderController::class, 'getHomeTypes']);
        });
        Route::apiResource('custom-folders', CustomFolderController::class);

        Route::prefix('custom-folder-fields')->group(function () {
            Route::post('/restore/{id}', [CustomFolderFieldController::class, 'restore']);
            Route::put('/bulk-update', [CustomFolderFieldController::class, 'bulkUpdate']);
            Route::delete('/bulk-delete', [CustomFolderFieldController::class, 'bulkDelete']);
            Route::patch('/bulk-restore', [CustomFolderFieldController::class, 'bulkRestore']);
            Route::get('/trashed', [CustomFolderFieldController::class, 'onlyDeleted']);
            Route::post('/bulk-update-custom-folder', [CustomFolderFieldController::class, 'bulkUpdateCustomFolder']);
        });
        Route::apiResource('custom-folder-fields', CustomFolderFieldController::class);

        Route::post('calendar-appointment/event/book', [CalendarAppointmentController::class, 'bookEventAppointment']);
        // New email box routes
        Route::prefix('reports')->group(function () {
            Route::post('/sales-performance', [ReportController::class, 'getSalesPerformance']);
            Route::post('/lost-opportunities', [ReportController::class, 'getLostOpportunities']);
            Route::post('/contacts-opportunities', [ReportController::class, 'getContactsAndOpportunities']);
            Route::post('/contact-conversion', [ReportController::class, 'getContactConversionReport']);
        });
        Route::prefix('email-sequences')->group(function () {
            Route::get('/', [EmailSequenceController::class, 'index']);
            Route::get('/all', [EmailSequenceController::class, 'all']);
            Route::post('/', [EmailSequenceController::class, 'store']);
            Route::get('/get-sequence-model', [EmailSequenceController::class, 'getSequenceModel']);
            Route::get('/get-sequence-model-list/{model}', [EmailSequenceController::class, 'getSequenceModellist']);
            Route::get('/step-types', [EmailSequenceController::class, 'getStepTypes']);
            Route::get('/template-tags', [EmailSequenceController::class, 'getTemplateTags']);
            Route::post('/check-contact-sequence', [EmailSequenceController::class, 'checkcontactsequence']);
            Route::get('/{id}/{type?}', [EmailSequenceController::class, 'show'])->where('type', 'full|sequencetabel|sequencestep');
            Route::put('/{id}', [EmailSequenceController::class, 'update']);
            Route::patch('/{id}/status', [EmailSequenceController::class, 'updateStatus']);
            Route::delete('/{id}', [EmailSequenceController::class, 'destroy']);
            Route::patch('/{id}/restore', [EmailSequenceController::class, 'restore']);
            Route::delete('/{id}/force', [EmailSequenceController::class, 'forceDelete']);
            Route::post('/{id}/publish', [EmailSequenceController::class, 'togglePublish']);
            Route::post('/check-reply', [EmailSequenceController::class, 'checkreply']);
        });
        Route::prefix('email-templates-sequences')->group(function () {
            Route::get('/', [EmailTemplatesSequenceController::class, 'index']);
            Route::get('/all', [EmailTemplatesSequenceController::class, 'all']);
            Route::get('/names', [EmailTemplatesSequenceController::class, 'getAllNames']);
            Route::post('/', [EmailTemplatesSequenceController::class, 'store']);
            Route::get('/{id}', [EmailTemplatesSequenceController::class, 'show']);
            Route::put('/{id}', [EmailTemplatesSequenceController::class, 'update']);
            Route::delete('/{id}', [EmailTemplatesSequenceController::class, 'destroy']);
            Route::patch('/{id}/restore', [EmailTemplatesSequenceController::class, 'restore']);
            Route::delete('/{id}/force', [EmailTemplatesSequenceController::class, 'forceDelete']);
        });

        Route::prefix('email-sequences-steps')->group(function () {
            Route::get('/', [EmailSequencesStepController::class, 'index']);
            Route::get('/connected-emails', [EmailSequencesStepController::class, 'getConnectedEmails']);
            Route::post('/', [EmailSequencesStepController::class, 'store']);
            Route::get('/trashed', [EmailSequencesStepController::class, 'trashed']);
            Route::get('/{id}', [EmailSequencesStepController::class, 'show']);
            // Route::put('/{id}', [EmailSequencesStepController::class, 'update']);
            Route::delete('/{id}', [EmailSequencesStepController::class, 'destroy']);
            Route::patch('/{id}/restore', [EmailSequencesStepController::class, 'restore']);
            Route::delete('/{id}/force', [EmailSequencesStepController::class, 'forceDelete']);
            Route::post('/bulk-store', [EmailSequencesStepController::class, 'bulkStore']);
            Route::put('/bulk-update', [EmailSequencesStepController::class, 'bulkUpdate']);
            Route::delete('/bulk-delete', [EmailSequencesStepController::class, 'bulkDelete']);
            Route::patch('/bulk-restore', [EmailSequencesStepController::class, 'bulkRestore']);
            Route::delete('/bulk-force-delete', [EmailSequencesStepController::class, 'bulkForceDelete']);
        });
        Route::prefix('default-email-templates')->group(function () {
            Route::get('/', [DefaultEmailTemplateController::class, 'index']);           // List all active templates
            Route::get('{id}', [DefaultEmailTemplateController::class, 'show']);        // Get single template
            Route::post('/', [DefaultEmailTemplateController::class, 'store']);         // Create template
            Route::put('{id}', [DefaultEmailTemplateController::class, 'update']);      // Update template
            Route::delete('{id}', [DefaultEmailTemplateController::class, 'destroy']);  // Soft delete / deactivate
            Route::post('{id}/activate', [DefaultEmailTemplateController::class, 'activate']); // Activate template
        });

        Route::prefix('workspace/integration')->group(function () {
            Route::post('/save', [WorkspaceIntegrationController::class, 'saveIntegration']);
            Route::get('/{id}', [WorkspaceIntegrationController::class, 'getIntegration']);
            Route::get('/all', [WorkspaceIntegrationController::class, 'getIntegrations']);
            Route::put('/update/{id}', [WorkspaceIntegrationController::class, 'updateIntegration']);
            Route::delete('/{id}', [WorkspaceIntegrationController::class, 'deleteIntegration']);
        });

        Route::prefix('integrations/maps')->group(function () {
            Route::get('config', [MapsIntegrationController::class, 'getConfig']);
            Route::post('google', [MapsIntegrationController::class, 'connectGoogle']);
            Route::post('google/disconnect', [MapsIntegrationController::class, 'disconnectGoogle']);
        });

        Route::prefix('email-settings')->group(function () {
            Route::post('/save', [EmailCampaignSettingController::class, 'saveEmailSettings']);
            Route::put('/update/{id}', [EmailCampaignSettingController::class, 'updateEmailSettings']);
            Route::delete('/delete/{id}', [EmailCampaignSettingController::class, 'deleteEmailSettings']);
            Route::get('/all', [EmailCampaignSettingController::class, 'listEmailSettings']);
            Route::get('/{id}', [EmailCampaignSettingController::class, 'getEmailSettings']);
        });

        Route::prefix('imap-smtp')->group(function () {
            Route::get('/all', [ImapSmtpIntegrationController::class, 'index']);
            Route::post('/save', [ImapSmtpIntegrationController::class, 'store']);
            Route::put('/update/{id}', [ImapSmtpIntegrationController::class, 'update']);
            Route::delete('/delete/{id}', [ImapSmtpIntegrationController::class, 'destroy']);
            Route::post('/test-connection', [ImapSmtpIntegrationController::class, 'testConnection']);
        });

        Route::post("share-pipeline", [PiplineController::class, "share"]);

        Route::get('inbox', [EmailLogController::class, 'inbox']);
        Route::get('sent', [EmailLogController::class, 'sent']);
        Route::get('read', [EmailLogController::class, 'read']);
        Route::get('unread', [EmailLogController::class, 'unread']);
        Route::put('inbox/{emailLog}/toggle-favorite', [EmailLogController::class, 'toggleFavorite']);

        // sms log routes
        Route::get('sms/inbox', [SmsLogController::class, 'inbox']);
        Route::get('sms/sent', [SmsLogController::class, 'sent']);
        Route::get('sms/read', [SmsLogController::class, 'read']);
        Route::get('sms/unread', [SmsLogController::class, 'unread']);
        Route::patch('mark-sms-read/{smsLog}', [SmsLogController::class, 'markAsRead']);
        Route::patch('mark-sms-unread/{smsLog}', [SmsLogController::class, 'markAsUnread']);
        Route::get('smsthread/{smsLog}', [SmsLogController::class, 'thread']);


        // Compose email via Gmail API
        // Route::post('compose', [EmailLogController::class, 'compose']);

        // Email actions
        Route::patch('mark-read/{emailLog}', [EmailLogController::class, 'markAsRead']);
        Route::patch('mark-unread/{emailLog}', [EmailLogController::class, 'markAsUnread']);
        Route::get('thread/{emailLog}', [EmailLogController::class, 'thread']);

        Route::apiResource('lead-sources', LeadSourceController::class);
        Route::get('lead-sources-dropdown', [LeadSourceController::class, 'list']);
        Route::put('lead-sources/{id}/toggle-status', [LeadSourceController::class, 'toggleStatus']);

        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout-all', [AuthController::class, 'logoutAll']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::get('/auth/check', [AuthController::class, 'check']);
        Route::post('/auth/refresh-token', [AuthController::class, 'refreshToken']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
        // Route::get('/dashboard', [\App\Http\Controllers\Api\DashboardController::class, 'index']);
        Route::get('/dashboard_metrics', [\App\Http\Controllers\Api\DashboardController::class, 'index']);
        Route::get('/dashboard-tasks', [\App\Http\Controllers\Api\DashboardController::class, 'task_list']);
        Route::get('/dashboard-revenue-task', [\App\Http\Controllers\Api\DashboardController::class, 'revenue_chart']);
        Route::get('/dashboard-sales-pipeline', [\App\Http\Controllers\Api\DashboardController::class, 'sales_pipeline']);
        Route::get('/dashboard-lead-report', [\App\Http\Controllers\Api\DashboardController::class, 'lead_report']);

        Route::prefix('roles-permissions')->group(function () {
            Route::get('roles', [RolePermissionController::class, 'listRoles']);
            Route::get('roles_list', [RolePermissionController::class, 'rolesList']);

            Route::post('roles', [RolePermissionController::class, 'createRole']);
            Route::post('roles/{role}/permissions', [RolePermissionController::class, 'assignPermissions']);
            Route::get('permissions', [RolePermissionController::class, 'listPermissions']);
            Route::get('roles/{role}/permissions', [RolePermissionController::class, 'getRolePermissions']);
            Route::patch('update-status', [RolePermissionController::class, 'updateRoleStatus']);
            Route::delete('roles/{role}', [RolePermissionController::class, 'deleteRole']);
            Route::get('auth-user-roles-permissions', [RolePermissionController::class, 'getAuthUserRolesAndPermissions']);
        });
        // Employees Routes
        Route::get('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'index']);
        Route::get('/employee-list', [\App\Http\Controllers\Api\EmployeeController::class, 'employeeList']);

        Route::get('/employees_dropdown', [\App\Http\Controllers\Api\EmployeeController::class, 'employeeDropdown']);

        Route::get('/employees/sales_agents', [\App\Http\Controllers\Api\EmployeeController::class, 'listSalesAgents']);
        Route::get('/employees/supervisors', [\App\Http\Controllers\Api\EmployeeController::class, 'listSupervisors']);
        Route::post('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'store']);
        Route::get('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'show']);
        Route::get('/employees/{id}/default-calendar', [\App\Http\Controllers\Api\EmployeeController::class, 'getEmployeeDefaultCalendar']);
        Route::put('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'update']);
        Route::delete('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'destroy']);
        Route::put('/employees/{id}/terminate', [\App\Http\Controllers\Api\EmployeeController::class, 'terminate']);
        Route::get('/employees-search', [\App\Http\Controllers\Api\EmployeeController::class, 'search']);
        Route::post("export-employees", EmployeesExportController::class);
        Route::get('/employee-pipeline', [\App\Http\Controllers\Api\EmployeeController::class, 'listEmployeesWithPipeline']);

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
        Route::get('/contacts-by-pipeline-stage', [\App\Http\Controllers\Api\ContactsController::class, 'getByPipelineStage']);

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

            // Get Floor Plan options
            Route::get('/floor-plan-options', 'getFloorPlanOptions');

            // Get Community
            Route::get('/get-communities', 'getCommunity');
        });

        Route::get("notification-count", [NotificationController::class, "notificationCount"]);

        //Notifications Routes
        Route::prefix('notifications')->group(function () {
            // List all notifications with filters + pagination
            Route::get('/', [NotificationController::class, 'index'])->name('notifications.index');

            // Create a new notification
            Route::post('/', [NotificationController::class, 'store'])->name('notifications.store');

            // Show specific notification details
            Route::get('/{notification}', [NotificationController::class, 'show'])->name('notifications.show');

            // Update notification details
            Route::put('/{notification}', [NotificationController::class, 'update'])->name('notifications.update');
            Route::patch('/{notification}', [NotificationController::class, 'update']);

            // Mark notifications with custom actions
            Route::patch('/{notification}/mark-as-read', [NotificationController::class, 'markAsRead'])->name('notifications.markAsRead');
            Route::patch('/{notification}/mark-as-updated', [NotificationController::class, 'markAsUpdated'])->name('notifications.markAsUpdated');
            Route::patch('/{notification}/mark-as-deleted', [NotificationController::class, 'markAsDeleted'])->name('notifications.markAsDeleted');
            Route::patch('/{notification}/mark-email-sent', [NotificationController::class, 'markEmailSent'])->name('notifications.markEmailSent');

            // Delete notification (hard delete)
            Route::delete('/{notification}', [NotificationController::class, 'destroy'])->name('notifications.destroy');

            Route::post('/mark-all-as-read', [NotificationController::class, 'markAllAsRead'])->name('notifications.markAllAsRead');
        });

        // Notification Triggers CRUD
        Route::apiResource('notification-triggers', NotificationTriggerController::class);

        // Report Schedules CRUD
        Route::apiResource('report-schedules', \App\Http\Controllers\Api\ReportScheduleController::class);
        Route::patch('report-schedules/{report_schedule}/toggle-status', [\App\Http\Controllers\Api\ReportScheduleController::class, 'toggleStatus']);

        // Audit Logs
        //----------------------------------
        Route::get("activities/{contact}", [AuditsController::class, "getContactAuditLogs"]);

        // Audit Logs
        //----------------------------------
        Route::get("activities", [AuditsController::class, "getAuditLogs"]);

        // Send message
        //----------------------------------
        Route::post("message-log", [MessageLogsController::class, "send"]);

        // get message logs
        //----------------------------------
        Route::get("message-logs/{contact}", [MessageLogsController::class, "getMessageLogs"]);


        Route::get('/contacts/{contact}/can-send-custom-message', [App\Http\Controllers\Api\MessageLogsController::class, 'canSendCustomMessage']);

        // Delete message logs
        //----------------------------------
        Route::delete("message-logs/{messageLog}", [MessageLogsController::class, "deleteMessageLog"]);

        // Mark message as read
        Route::patch("message-logs/{messageLog}/read", [MessageLogsController::class, "markAsRead"]);

        // Mark multiple messages as read
        Route::patch("message-logs/mark-read", [MessageLogsController::class, "markMultipleAsRead"]);

        // Get message statistics for a contact
        Route::get("message-logs/{contact}/stats", [MessageLogsController::class, "getMessageStats"]);

        // Tags
        //----------------------------------
        Route::apiResource("tags", TagsController::class);

        // Regions
        //----------------------------------
        Route::apiResource("regions", RegionController::class);

        // Statuses
        //----------------------------------
        Route::apiResource("statuses", StatusController::class);
        Route::get('/get-property-category', [ProductTypeCategoryController::class, 'getPropertytype']);
        Route::get('/get-status', [StatusController::class, 'getStatus']);
        Route::get('/get-home-designs-stories', [HomeDesignStoryController::class, 'getHomeDesignStory']);
        Route::get('/get-home-designs-status', [HomeDesignStatusController::class, 'getHomeDesignStatus']);

        Route::apiResource("home-designs-status", HomeDesignStatusController::class);


        // Products
        //----------------------------------
        Route::post("products/shopify-sync-bulk", [\App\Http\Controllers\Api\ProductController::class, "bulkSyncToShopify"]);
        Route::get("products/list", [ProductController::class, "list"]);
        Route::post("delete-products", [\App\Http\Controllers\Api\ProductController::class, "deleteProducts"]);
        Route::post("products/{id}/shopify-delete", [\App\Http\Controllers\Api\ProductController::class, "deleteFromShopify"]);
        Route::apiResource("products", \App\Http\Controllers\Api\ProductController::class);

        // Saved Routes
        //----------------------------------
        Route::apiResource("saved-routes", SavedRouteController::class);

        // Geocoded Contacts for Route Planner
        //----------------------------------
        Route::get("contacts/geocoded", [\App\Http\Controllers\Api\GeocodedContactsController::class, "index"]);


        // Model Homes
        //----------------------------------
        Route::apiResource("model-homes", ModelHomeController::class);

        Route::prefix('model-home-file-management/{modelhome}')->group(function () {
            Route::get('files', [ModelHomeFileController::class, 'index']);
            Route::post('files', [ModelHomeFileController::class, 'store']);
            Route::get('files/{fileId}', [ModelHomeFileController::class, 'show']);
            Route::put('files/{fileId}', [ModelHomeFileController::class, 'update']);
            Route::delete('files/{fileId}', [ModelHomeFileController::class, 'destroy']);
            Route::patch('files/{fileId}/toggle-online', [ModelHomeFileController::class, 'toggleOnline']);
            Route::patch('files/{fileId}/sort-order', [ModelHomeFileController::class, 'updateSortOrder']);
        });


        Route::post("model-home-files/{model_home}", [ModelHomeController::class, "updateMotelHomeFiles"]);

        // Product Type Categories
        //----------------------------------
        Route::apiResource("product-type-categories", ProductTypeCategoryController::class);

        // Community Types
        //----------------------------------
        Route::apiResource("community-types", CommunityTypeController::class);

        // Communities
        //----------------------------------
        Route::apiResource("communities", CommunityController::class);
        Route::delete("file-delete/{fileId}", [CommunityController::class, "videoDelete"]);

        // Update Communities files
        //----------------------------------
        Route::post("community-files/{community}", [CommunityController::class, "updateCommunityFiles"]);

        // Community File Management
        Route::prefix('community-file-management/{community}')->group(function () {
            Route::get('files', [CommunityFileController::class, 'index']);
            Route::post('files', [CommunityFileController::class, 'store']);
            Route::get('files/{fileId}', [CommunityFileController::class, 'show']);
            Route::put('files/{fileId}', [CommunityFileController::class, 'update']);
            Route::delete('files/{fileId}', [CommunityFileController::class, 'destroy']);
            Route::patch('files/{fileId}/toggle-online', [CommunityFileController::class, 'toggleOnline']);
            Route::patch('files/{fileId}/sort-order', [CommunityFileController::class, 'updateSortOrder']);
        });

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
        Route::post('home-designs/{homeDesign}', [HomeDeisgnController::class, 'update']);
        Route::get('/get-home-designs', [HomeDeisgnController::class, 'getHomeDesigns']);
        Route::get('home-design/export-data', HomeDesignExportController::class);

        // Home Designs  file management
        //----------------------------------

        Route::prefix('home-design-file-management/{homeDesign}')->group(function () {
            Route::get('files', [HomeDesignFileController::class, 'index']);
            Route::post('files', [HomeDesignFileController::class, 'store']);
            Route::get('files/{fileId}', [HomeDesignFileController::class, 'show']);
            Route::put('files/{fileId}', [HomeDesignFileController::class, 'update']);
            Route::delete('files/{fileId}', [HomeDesignFileController::class, 'destroy']);
            Route::patch('files/{fileId}/toggle-online', [HomeDesignFileController::class, 'toggleOnline']);
            Route::patch('files/{fileId}/sort-order', [HomeDesignFileController::class, 'updateSortOrder']);
        });

        Route::prefix('lot-file-management/{lot}')->group(function () {
            Route::get('files', [LotFileManagmentController::class, 'index']);
            Route::post('files', [LotFileManagmentController::class, 'store']);
            Route::get('files/{fileId}', [LotFileManagmentController::class, 'show']);
            Route::put('files/{fileId}', [LotFileManagmentController::class, 'update']);
            Route::delete('files/{fileId}', [LotFileManagmentController::class, 'destroy']);
            Route::patch('files/{fileId}/toggle-online', [LotFileManagmentController::class, 'toggleOnline']);
            Route::patch('files/{fileId}/sort-order', [LotFileManagmentController::class, 'updateSortOrder']);
        });


        //Home Design stories
        //----------------------------------

        Route::apiResource('home-design-stories', HomeDesignStoryController::class);

        //Home Design Series
        Route::apiResource('home-design-series', HomeDesignSeriesController::class);

        // Import contacts
        //----------------------------------
        Route::post('import-contacts', [ContactImportController::class, 'import']);

        // Piplines
        //----------------------------------
        Route::apiResource("piplines", PiplineController::class);
        Route::get('pipelines_list', [PiplineController::class, 'pipelinesList']);


        // Appointments
        //----------------------------------
        Route::apiResource("appointments", AppointmentController::class);



        Route::apiResource("notes", NotesController::class)->except(['update']);
        Route::post("notes/{note}", [NotesController::class, "update"]);

        // Add Note Attachments
        //----------------------------------
        Route::post("note-attachments/{note}", [NoteAttachmentsController::class, "addAttachments"]);
        Route::post('/save-language', [\App\Http\Controllers\Api\EmployeeController::class, 'saveLanguage']);

        // Delete Note Documents
        //----------------------------------
        Route::delete("note-attachments/{note}", [NoteAttachmentsController::class, "removeAttachments"]);


        Route::delete('tasks/delete-by-contact', [TasksController::class, "deleteByContact"]);
        Route::apiResource("tasks", TasksController::class)->except(['update']);
        Route::post("tasks/{task}", [TasksController::class, "update"]);

        // Add Task Attachments
        //----------------------------------
        Route::post("task-attachments/{task}", [TaskAttachmentsController::class, "addAttachments"]);

        // Delete Task Documents
        //----------------------------------
        Route::delete("task-attachments/{task}", [TaskAttachmentsController::class, "removeAttachments"]);

        // Contacts Routes
        //----------------------------------
        Route::get('/contacts/email-campaign', [ContactsController::class, 'getContactsForEmailCampaign']);
        Route::apiResource("contacts", ContactsController::class)->except("destroy");
        Route::get('/contacts_list', [ContactsController::class, 'listContacts']);
        Route::get('/edit_contact_details/{contact}', [ContactsController::class, 'showForEdit']);
        Route::get('/contacts_dropdown', [ContactsController::class, 'contactsDropdown']);
        Route::get('/appointment_list', [CalendarAppointmentController::class, 'appointment_list']);

        Route::get('/contacts-upload-files', [ContactUploadController::class, 'getUserUploads']);
        Route::post('/contacts-upload-file', [ContactUploadController::class, 'store']);
        // Route::get('/contacts-upload-mapping/{upload_id}', [ContactUploadController::class, 'getMappingArray']);
        Route::post('/contacts-upload-mapping-save/{upload_id}', [ContactUploadController::class, 'savemapping']);
        Route::post('/contacts-upload-check-existence/{upload_id}', [ContactUploadController::class, 'checkExistence']);
        Route::get('/contact-uploads/{upload_id}/logs', [ContactUploadController::class, 'getUploadLogs']);
        Route::get('/contact-download-logs/{upload_id}', [ContactUploadController::class, 'downloadCsv']);

        // contact list api
        Route::get('/contacts-emails', [ContactsController::class, 'getContactEmailsForDropdown']);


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
            Route::get('/{call}/recording', [CallController::class, 'getRecording']);
            Route::delete('/{call}', [CallController::class, 'deleteCallLog']);
            Route::get('/{contact}/stats', [CallController::class, 'getCallStats']);
        });

        Route::get('/twilio/token', [CallController::class, 'getToken']);

        // Email endpoints
        //----------------------------------
        Route::apiResource("email-logs", EmailLogController::class);


        // opportunity Stages
        //----------------------------------
        Route::apiResource("opportunity-stages", OpportunityStageController::class)
            ->except(["store", "update"]);

        //Update Opportunity Stage Reorder
        Route::post('/opportunity-stages-reorder', [OpportunityStageController::class, 'reorderOpportunityStages']);

        // opportunity Statuses
        //----------------------------------
        Route::apiResource("opportunity-statuses", OpportunityStatusController::class);
        Route::get('opportunity-values', [OpportunityController::class, 'values']);

        // Opportunities
        //----------------------------------
        Route::apiResource("opportunities", OpportunityController::class);
        Route::post('/opportunities-with-contact', [OpportunityController::class, 'storeWithContact']);
        Route::get('/get-priority-list', [OpportunityController::class, 'getPriorityList']);
        Route::get('/opportunities_list', [OpportunityController::class, 'opportunitiesList']);
        Route::get('/edit-opportunity/{opportunity}', [OpportunityController::class, 'editOpportunity']);
        
        // Add Opportunity Documents
        Route::post("opportunity-documents/{opportunity}", [\App\Http\Controllers\Api\OpportunityDocumentsController::class, "addDocuments"]);
        Route::delete("opportunity-documents/{opportunity}", [\App\Http\Controllers\Api\OpportunityDocumentsController::class, "removeDocuments"]);



        // Update Opportunity
        //----------------------------------
        // Route::post("opportunities/{opportunity}", [OpportunityController::class, "update"]);

        // Reorder Opportunities
        //----------------------------------
        Route::post('/opportunities-reorder', [OpportunityController::class, 'reorderOpportunities']);
        Route::post('/opportunities-bulk-transfer', [OpportunityController::class, 'bulkTransfer']);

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
        Route::get('calendars/dropdown', [CalendarController::class, 'dropdown']);
        Route::get('calendars/list', [CalendarController::class, 'list']);
        Route::apiResource("calendars", CalendarController::class);
        Route::get('calendars/{calendar}/slots', [CalendarController::class, 'slots']);
        Route::post('calendars/{id}/duplicate', [CalendarController::class, 'duplicate']);
        Route::post('calendars/{id}/archive', [CalendarController::class, 'archive']);
        Route::post('calendars/{id}/toggle-status', [CalendarController::class, 'toggleStatus']);
        Route::put('calendars/{id}/availability', [CalendarController::class, 'updateAvailability']);
        Route::get('calendars/{id}/share-calendar', [CalendarController::class, 'shareCalendar']);
        Route::post('/calendars/{calendar}/upload-logo', [CalendarController::class, 'uploadCalendarLogo']);


        //Calendar Appointment
        Route::get('calendar-appointment', [CalendarAppointmentController::class, 'index']);
        Route::get('calendar-appointment-list', [CalendarAppointmentController::class, 'list']);
        Route::get('calendar-appointment/{id}/details', [CalendarAppointmentController::class, 'showDetail']);
        // Get single appointment
        Route::get('calendar-appointment/{calendar}/availability', [CalendarAppointmentController::class, 'availability']);

        Route::put('calendar-appointment/{id}/cancel', [CalendarAppointmentController::class, 'cancel']);
        Route::put('calendar-appointment/{id}/reschedule', [CalendarAppointmentController::class, 'reschedule']);

        Route::put('calendar-appointment/{id}', [CalendarAppointmentController::class, 'update']); // Edit/Update
        Route::put('calendar-appointment/event/{id}', [CalendarAppointmentController::class, 'updateEventAppointment']);
        Route::delete('calendar-appointment/{id}', [CalendarAppointmentController::class, 'destroy']); // Delete
        Route::post('calendar-appointment/{id}/detach-meeting-platform', [CalendarAppointmentController::class, 'detachMeetingPlatform']);


        // Languages
        //----------------------------------
        Route::apiResource("languages", LanguageController::class);

        // Get Employee Profile
        //----------------------------------
        Route::get("employee-profile", [EmployeeProfileController::class, "getEmployeeProfile"]);

        // Get Employee Profile Picture
        //----------------------------------
        Route::get("employee-profile-picture", [EmployeeProfileController::class, "getEmployeeProfilePicture"]);

        // Update Employee Profile
        //----------------------------------
        Route::post("employee-profile", [EmployeeProfileController::class, "updateEmployeeProfile"]);

        //Delete Profile Image
        Route::post('/employee/remove-profile-picture', [EmployeeProfileController::class, 'removeProfilePicture']);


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
        Route::get("business-profile-list", [BusinessProfileController::class, "getBusinessProfileList"]);

        Route::get("get-company-name/{lang}", [BusinessProfileController::class, "getCompanyName"]);

        // Get Business Logo
        //----------------------------------
        Route::get("business-logo", [BusinessProfileController::class, "getCompanyLogo"]);

        // Update Business Profile
        //----------------------------------
        Route::post("business-profile", [BusinessProfileController::class, "updateBusinessProfile"]);

        // Update Business Logo
        //----------------------------------
        Route::post("business-logo", [BusinessProfileController::class, "uploadBusinessLogo"]);

        // Get Business favicon
        //----------------------------------
        Route::get('/business-favicon', [BusinessProfileController::class, 'favicon']);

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

        // Email Marketing
        Route::get('email-marketing/statistics', [EmailMarketingController::class, 'getStatistics']);
        Route::post('email-marketing/{email_marketing}/toggle-status', [EmailMarketingController::class, 'toggleStatus']);
        Route::post('email-marketing/{email_marketing}/update-schedule', [EmailMarketingController::class, 'updateSchedule']);
        Route::post('email-marketing/{email_marketing}/update-settings', [EmailMarketingController::class, 'updateSettings']);
        Route::get('email-marketing/report', [EmailMarketingController::class, 'getreport']);
        Route::apiResource('email-marketing', EmailMarketingController::class);

        // Email Marketing Sequences
        Route::prefix('email-marketing-sequences')->group(function () {
            Route::get('/', [EmailMarketingSequenceController::class, 'index']);
            Route::post('bulk-sync', [EmailMarketingSequenceController::class, 'bulkSync']);
        });

        // Email Marketing Settings
        Route::apiResource('email-marketing-settings', EmailMarketingSettingController::class);

        // Email Campaigns
        Route::apiResource('email-campaigns', EmailCampaignController::class);
        Route::post('/email-campaigns/{emailCampaign}/send', [EmailCampaignController::class, 'send']);

        Route::apiResource('email-template-parts', EmailTemplatePartController::class);
        Route::post('/email-template-parts/{emailTemplatePart}/preview', [EmailTemplatePartController::class, 'preview']);
        // Route::get('/email-templates/headers-and-footers', [EmailTemplateController::class, 'getHeadersAndFooters']);

        // Email Templates
        Route::apiResource('email-templates', EmailTemplatesController::class);

        Route::apiResource('email-template-folders', EmailTemplateFolderController::class);
        // Route::post('/email-templates/{emailTemplate}/preview', [EmailTemplateController::class, 'preview']);
        // Route::get('/email-templates-categories', [EmailTemplateController::class, 'getCategories']);

        // Add Email Template Attachments
        //----------------------------------
        Route::post("email-template-attachments/{email_template}", [EmailTemplatesController::class, "addAttachments"]);

        // Delete Email Template Attachments
        //----------------------------------
        Route::delete("email-template-attachments/{email_template}", [EmailTemplatesController::class, "removeAttachments"]);


        Route::get('/whatsapp-templates', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'index']);
        Route::get('/whatsapp-templates/approved', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'getApprovedTemplates']);
        Route::get('/whatsapp-templates/{template}', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'show']);
        Route::get('/whatsapp-templates/{template}/status', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'getStatus']);
        Route::post('/whatsapp-templates/sync', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'syncTemplates']);

        Route::post('/whatsapp-phone-numbers', [App\Http\Controllers\Api\WhatsAppPhoneNumberController::class, 'store']);
        Route::put('/whatsapp-phone-numbers/{phoneNumber}/status', [App\Http\Controllers\Api\WhatsAppPhoneNumberController::class, 'updateStatus']);
        Route::delete('/whatsapp-phone-numbers/{phoneNumber}', [App\Http\Controllers\Api\WhatsAppPhoneNumberController::class, 'destroy']);
        Route::get('/whatsapp-phone-numbers/available', [App\Http\Controllers\Api\WhatsAppPhoneNumberController::class, 'getAvailablePhoneNumbers']);
        Route::get('/whatsapp-phone-numbers', [App\Http\Controllers\Api\WhatsAppPhoneNumberController::class, 'index']);
        // Template analytics using Facebook API
        Route::get('/whatsapp-templates/{template}/report', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'getTemplateReport']);
        Route::get('/whatsapp-templates/analytics/summary', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'getTemplatesAnalyticsSummary']);

        Route::get('/whatsapp/meta-business-status', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'getMetaBusinessStatus']);



        // Update employee opportunity settings
        //----------------------------------
        Route::post("employee-opportunity-settings", UpdateEmployeeOpportunitySettingsController::class);

        // Google drive endpoints
        //----------------------------------
        Route::get('google-drive-integration', [GoogleConnectController::class, 'connect'])->name('google.drive.connect');
        Route::get('google-connect', [GoogleConnectController::class, 'redirect']);
        Route::post('/drive-disconnect', [GoogleDriveController::class, 'disconnectProvider']);

        Route::post('/drive-provider', [GoogleDriveController::class, 'setProvider']);
        Route::get('/drive-status', [GoogleDriveController::class, 'status']);
        Route::get('/drive-list', [GoogleDriveController::class, 'listFiles']);
        Route::get('/drive-list-folder', [GoogleDriveController::class, 'listFolders']);
        Route::post('/drive-folder', [GoogleDriveController::class, 'createFolder']);
        Route::post('/drive-upload', [GoogleDriveController::class, 'upload']);
        Route::post('/drive-chunk-upload', [GoogleDriveController::class, 'chunkUpload']);
        Route::delete('/drive-delete/{path}', [GoogleDriveController::class, 'delete']);
        Route::get('/drive-view/{path}', [GoogleDriveController::class, 'viewFile']);
        Route::get('/drive-download/{path}', [GoogleDriveController::class, 'downloadFile']);
        Route::get('/drive-trash', [GoogleDriveController::class, 'listTrash']);
        Route::post('/drive-restore/{id}', [GoogleDriveController::class, 'restore']);
        Route::delete('/drive-hard-delete/{id}', [GoogleDriveController::class, 'hardDelete']);
        Route::get('google-drive/account-email', [GoogleDriveController::class, 'getConnectedAccountEmail']);
        Route::put('google-drive/rename/{id}', [GoogleDriveController::class, 'rename']);
        Route::get('google-drive/breadcrumbs', [GoogleDriveController::class, 'breadcrumbs']);

        // Dropbox
        Route::get('dropbox-integration', [DropboxController::class, 'connect'])->name('dropbox.connect');
        Route::get('dropbox/auth-url', [DropboxController::class, 'getAuthUrl']);
        Route::get('dropbox/list', [DropboxController::class, 'listFiles']);
        Route::get('dropbox/list-folder', [DropboxController::class, 'listFolders']);
        Route::get('dropbox/trash', [DropboxController::class, 'listTrash']);
        Route::post('dropbox/restore/{id}', [DropboxController::class, 'restore'])->where('id', '.*');
        Route::delete('dropbox/delete/{id}', [DropboxController::class, 'delete'])->where('id', '.*');
        Route::delete('dropbox/hard-delete/{id}', [DropboxController::class, 'hardDelete'])->where('id', '.*');

        // New routes for Dropbox
        Route::post('dropbox/folder', [DropboxController::class, 'createFolder']);
        Route::post('dropbox/upload', [DropboxController::class, 'upload']);
        Route::post('dropbox/chunk-upload', [DropboxController::class, 'chunkUpload']);
        Route::match(['post', 'put'], 'dropbox/rename/{id}', [DropboxController::class, 'rename'])->where('id', '.*');
        Route::get('dropbox/view/{id}', [DropboxController::class, 'viewFile'])->where('id', '.*');
        Route::get('dropbox/download/{id}', [DropboxController::class, 'downloadFile'])->where('id', '.*'); // Use wildcard for path


        Route::post('/whatsapp-templates', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'store']);

        Route::post('/whatsapp-templates/{template}', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'update']);

        Route::delete('/whatsapp-templates/{template}', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'destroy']);

        Route::post('/whatsapp-templates/{template}/send', [App\Http\Controllers\Api\WhatsAppTemplateController::class, 'sendMessage']);

        Route::post('/fetch-templates-from-whatsapp', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'fetchTemplatesFromWhatsApp']);

        Route::prefix('integrations/whatsapp')->group(function () {
            Route::post('/save-credentials', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'saveCredentials']);
            Route::get('/status', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'getStatus']);
            Route::delete('/disconnect', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'disconnect']);

            Route::post('/get-available-waba-accounts', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'getAvailableWabaAccounts']);
            Route::post('/select-waba-account', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'selectWabaAccount']);
            Route::get('/stored-waba-accounts', [App\Http\Controllers\Api\WhatsAppIntegrationController::class, 'getStoredWabaAccounts']);
        });




        // Filesentry endpoints
        //----------------------------------
        Route::post("filesentry-register", [FilesEntryController::class, "register"]);
        Route::post("filesentry-login", [FilesEntryController::class, "login"]);
        Route::get("/filesentry-files-list", [FilesEntryController::class, "listFilesOnly"]);
        Route::get("/filesentry-files-list-folder", [FilesEntryController::class, "listFolders"]);
        Route::get('/filesentry-trash', [FilesEntryController::class, 'viewTrash']);
        Route::get('/filesentry-view/{path}', [FilesEntryController::class, 'viewFile']);
        Route::get('/filesentry-folder-detail/{path}', [FilesEntryController::class, 'folderDetail']);
        Route::post("filesentry-folder", [FilesEntryController::class, "createFolder"]);
        Route::post('/filesentry-restore/{id}', [FilesEntryController::class, 'restore']);
        Route::post('/filesentry-upload', [FilesEntryController::class, 'upload']);
        Route::get('/filesentry-download/{path}', [FilesEntryController::class, 'download']);
        Route::put('filesentry-folder-rename/{path}', [FilesEntryController::class, 'renameFolder']);
        Route::delete('/filesentry-delete/{path}', [FilesEntryController::class, 'delete']);
        Route::delete('/filesentry-hard-delete/{path}', [FilesEntryController::class, 'deleteHard']);
        Route::get('/filesentry-breadcrumbs', [FilesEntryController::class, 'getBreadCrums']);
        Route::post("check-email", CheckEmailController::class);
        Route::post('/filesentry-chunk-upload', [FilesEntryController::class, 'chunkUpload']);


        //edifice integration
        Route::prefix('edifice')->group(function () {
            Route::post('/create-account', [App\Http\Controllers\Api\EdificeController::class, 'createAccount']);
            Route::get('/status', [App\Http\Controllers\Api\EdificeController::class, 'getStatus']);
            Route::post('/disconnect', [App\Http\Controllers\Api\EdificeController::class, 'disconnect']);
        });
        //linkhive integration
        Route::prefix('linkhive')->group(function () {
            Route::post('/create-account', [App\Http\Controllers\Api\LinkHiveController::class, 'createAccount']);
            Route::get('/status', [App\Http\Controllers\Api\LinkHiveController::class, 'getStatus']);
            Route::post('/disconnect', [App\Http\Controllers\Api\LinkHiveController::class, 'disconnect']);
            Route::post('/sync-profile', [App\Http\Controllers\Api\LinkHiveController::class, 'syncProfile']);
        });
        // Email Integration Routes
        Route::get('/gmail/auth-url', [App\Http\Controllers\Api\EmailIntegrationController::class, 'getGmailAuthUrl']);
        Route::get('/gmail/status', [App\Http\Controllers\Api\EmailIntegrationController::class, 'getGmailStatusForEmployee']);
        Route::post('/gmail/disconnect', [App\Http\Controllers\Api\EmailIntegrationController::class, 'disconnectGmailForEmployee']);
        //Route::get('/email/getGmailAuthUrl', [App\Http\Controllers\Api\EmailIntegrationController::class, 'getGmailAuthUrl']);
        // Route::post('/email/login-gmail', [App\Http\Controllers\Api\EmailIntegrationController::class, 'loginWithGmail']);
        // Route::post('/email/login-outlook', [App\Http\Controllers\Api\EmailIntegrationController::class, 'loginWithOutlook']);
        // Route::get('/email/gmail-emails', [App\Http\Controllers\Api\EmailIntegrationController::class, 'listGmailEmails']);
        // Route::get('/email/outlook-emails', [App\Http\Controllers\Api\EmailIntegrationController::class, 'listOutlookEmails']);
        // Route::get('/email/integration-status', [App\Http\Controllers\Api\EmailIntegrationController::class, 'getStatus']);
        // Route::post('/email/disconnect-gmail', [App\Http\Controllers\Api\EmailIntegrationController::class, 'disconnectGmail']);
        // Route::post('/email/disconnect-outlook', [App\Http\Controllers\Api\EmailIntegrationController::class, 'disconnectOutlook']);

        // Check Grammer endpoints
        //----------------------------------
        Route::post("fix-grammar", [GrammarController::class, 'fixGrammar']);

        Route::get("grammar-provider", [GrammarController::class, 'getprovider']);
        Route::post("grammar-provider", [GrammarController::class, 'addProvider']);
        Route::delete("grammar-provider", [GrammarController::class, 'deleteProvider']);

        // Twilio master setup endpoints
        //----------------------------------
        Route::get("twilio-details", [TwilioSetupController::class, 'getTwilioDetails']);
        Route::post("twilio-details", [TwilioSetupController::class, 'updateTwilioDetails']);
        Route::delete("twilio-details", [TwilioSetupController::class, 'removeTwilioDetails']);
        Route::post("store-additional-number", [TwilioSetupController::class, 'storeAdditionalNumber']);
        Route::get("get-available-number", [TwilioSetupController::class, 'pullAvailablePhone']);
        Route::get("get-all-phone-number", [TwilioSetupController::class, 'getAllPhoneNo']);

        Route::delete("delete-selected-phone", [TwilioSetupController::class, 'releaseBySid']);
        Route::post('/twilio/sms-handler', function () {
            return response('SMS received');
        })->name('twilio.sms.handler');

        Route::post('/twilio/voice-handler', function () {
            return response('Voice call received');
        })->name('twilio.voice.handler');
        // Lots
        Route::apiResource("lots", LotController::class);
        // Construction Tracking
        Route::apiResource("construction-trackings", ConstructionTrackingController::class);
        // Pre-Construction Schedules
        Route::apiResource("pre-construction-schedules", PreConstructionScheduleController::class);

        // Lot Statuses
        Route::apiResource("lot-statuses", LotStatusController::class);
        Route::get('lot-statuses-active', [LotStatusController::class, 'getAllActive']);

        //Qmi Lots
        Route::get('qmi-lots', [LotController::class, 'qmiLots']);

        Route::get('qmi-lots/{lot}/pdf', [LotController::class, 'generateQmiPdf']);
        Route::post('send-qmi-email', [LotController::class, 'sendQmiEmail']);
        // QMI List routes
        // QMI List routes
        Route::get('qmi-lots/download-list-pdf', [LotController::class, 'downloadQmiListPdf']);
        Route::post('send-qmi-list-email', [LotController::class, 'sendQmiListEmail']);
        // routes/api.php
        Route::post('send-combined-qmi-email', [LotController::class, 'sendCombinedQmiEmail']);

        // Outlook endpoints
        //----------------------------------
        Route::get('/connected-account', [EmailLogController::class, 'getConnectedAccount']);
        Route::post('/sign-out-all-account', [EmailLogController::class, 'signOutAllAccount']);
        Route::post('/disconnect-selected-account', [EmailLogController::class, 'disconnectSelectedAcc']);
        Route::post('/activate-email', [EmailLogController::class, 'activateEmail']);
        Route::get('/outlook/auth-url', [OutlookController::class, 'getAuthUrl']);
        Route::get('/outlook/integration', [OutlookController::class, 'getOutlookIntegration']);
        Route::delete('/outlook/integration', [OutlookController::class, 'deleteOutlookIntegration']);

        Route::prefix('lots/{lot}/files')->group(function () {
            Route::get('/', [LotFileController::class, 'index']);

            Route::post('/upload', [LotFileController::class, 'store']);

            Route::get('/download/{fileId}', [LotFileController::class, 'download']);

            Route::delete('/{fileId}', [LotFileController::class, 'destroy']);

            Route::delete('/', [LotFileController::class, 'destroyMultiple']);
        });

        // Gotincite URL
        //----------------------------------
        Route::get('/gotincite/url', GotinciteController::class);

        Route::apiResource('gallery-categories', GalleryCategoryController::class);
        Route::get('gallery-categories/type/{type}', [GalleryCategoryController::class, 'getByType']);
        Route::patch('gallery-categories/{id}/mark-default', [GalleryCategoryController::class, 'markAsDefault']);
        Route::patch('gallery-categories/{id}/mark-non-default', [GalleryCategoryController::class, 'markAsNonDefault']);

        // Stripe Payment routes
        Route::prefix('stripe')
            ->group(function () {
                Route::get('/config', [StripeController::class, 'config']);
                Route::post('/payment-intents', [StripeController::class, 'createPaymentIntent']);
                Route::post('/payment-intents/confirm', [StripeController::class, 'confirmPayment']);
                Route::get('/payment-intents/details', [StripeController::class, 'getPaymentIntentDetails']);
                Route::post('/refunds', [StripeController::class, 'createRefund']);
                Route::post('/customers', [StripeController::class, 'createCustomer']);
                Route::post('/checkout/session', [StripeController::class, 'createCheckoutSession']);
                Route::post('/payments/capture', [StripeController::class, 'capturePayment']);
                Route::post('/payments/cancel', [StripeController::class, 'cancelPayment']);
                Route::get('/sessions/details', [StripeController::class, 'getSessionDetails']);
            });
        // Stripe Connect routes
        Route::prefix('stripe')
            ->group(function () {
                Route::get('/connect', [StripeConnectController::class, 'connect']);
                Route::get('/connect/status', [StripeConnectController::class, 'status']);
                Route::post('/connect/disconnect', [StripeConnectController::class, 'disconnect']);
                Route::get('/connect/callback', [StripeConnectController::class, 'callback'])->name('stripe.connect.callback');
            });

        // Ninja Support URL
        //----------------------------------
        Route::get('/ninja-support-url', NinjaSupportController::class);

        // Sendgrid Mail Setup
        //----------------------------------
        Route::get('sendgrid/integration', [MailSetupController::class, 'getMailDetails']);
        Route::post('sendgrid/integration', [MailSetupController::class, 'updateMailDetails']);
        Route::delete('sendgrid/integration', [MailSetupController::class, 'removeMailDetails']);

        // Employee Import Routes
        //----------------------------------
        Route::post('products/bulk-delete', [ProductController::class, 'deleteProducts']);
        Route::apiResource('products', ProductController::class);

        Route::get('download-employee-demo', [EmployeeImportController::class, 'downloadDemo']);
        Route::post('import-employees', [EmployeeImportController::class, 'import']);

        Route::get('facebookconnect/integration', [FacebookController::class, 'getFacebookIntegration']);
        Route::delete('facebookconnect/integration', [FacebookController::class, 'deleteFacebookIntegration']);

        // Shopify Integration (Authenticated Routes)
        Route::prefix('shopify')->group(function () {
            //install 
            Route::get('install', [ShopifyController::class, 'install']);


            // Customers
            Route::get('customers', [ShopifyController::class, 'getCustomers']);
            Route::post('customers', [ShopifyController::class, 'storeCustomer']);
            Route::put('customers/{customerId}', [ShopifyController::class, 'updateCustomer']);
            Route::delete('customers/{customerId}', [ShopifyController::class, 'deleteCustomer']);

            // Products
            Route::post('sync-products', [ShopifyController::class, 'syncProducts']);
            Route::get('products', [ShopifyController::class, 'getProducts']);
            Route::post('products', [ShopifyController::class, 'storeProduct']);
            Route::put('products/{productId}', [ShopifyController::class, 'updateProduct']);
            Route::delete('products/{productId}', [ShopifyController::class, 'deleteProduct']);

            // Orders
            Route::get('orders', [ShopifyController::class, 'getOrders']);
            Route::post('orders', [ShopifyController::class, 'storeOrder']);
            Route::put('orders/{orderId}', [ShopifyController::class, 'updateOrder']);
            Route::delete('orders/{orderId}', [ShopifyController::class, 'deleteOrder']);

            // Payments & Transactions
            Route::get('orders/{orderId}/transactions', [ShopifyController::class, 'getTransactions']);
            Route::post('orders/{orderId}/transactions', [ShopifyController::class, 'createTransaction']);
            Route::post('orders/{orderId}/capture', [ShopifyController::class, 'capturePayment']);
            Route::post('orders/{orderId}/refund', [ShopifyController::class, 'refundPayment']);
            Route::post('orders/{orderId}/void', [ShopifyController::class, 'voidPayment']);

            // Webhook Management
            Route::post('webhooks/register', [ShopifyController::class, 'registerWebhooks']);
            Route::get('{id}/webhooks', [ShopifyController::class, 'listWebhooks']);
            Route::delete('{id}/webhooks/{webhookId}', [ShopifyController::class, 'deleteWebhook']);

            // Shop Management
            Route::post('/', [ShopifyController::class, 'store']);
            Route::get('/', [ShopifyController::class, 'index']);
            Route::get('{id}', [ShopifyController::class, 'show']);
            Route::delete('{id}', [ShopifyController::class, 'destroy']);
        });
    });

    Route::get('dropbox/thumbnail', [DropboxController::class, 'thumbnail'])->name('api.dropbox.thumbnail');
    Route::get('dropbox/share/{id}', [DropboxController::class, 'share'])->name('api.dropbox.share')->where('id', '.*');
});



Route::get('google-callback', [GoogleConnectController::class, 'callback'])->name('google.drive.callback');
Route::get('/gmail-callback', [App\Http\Controllers\Api\EmailIntegrationController::class, 'gmailCallback'])->name('gmail.callback');

Route::get('/webhooks/whatsapp', [App\Http\Controllers\Api\WhatsAppWebhookController::class, 'verify']);
Route::post('/webhooks/whatsapp', [App\Http\Controllers\Api\WhatsAppWebhookController::class, 'handleWebhook']);
Route::get('/whatsapp/webhook/master', [App\Http\Controllers\Api\WhatsAppMasterWebhookController::class, 'verifyMaster']);
Route::post('/whatsapp/webhook/master', [App\Http\Controllers\Api\WhatsAppMasterWebhookController::class, 'handleMasterWebhook']);

Route::post('/webhooks/gmail/{tenantId}/{employeeId}', [App\Http\Controllers\Api\GmailWebhookController::class, 'handleGmailWebhook']);

//email template status webhook
Route::get('/webhooks/template/status', [App\Http\Controllers\Api\TemplateStatusWebHookController::class, 'verify']);
Route::post('/webhooks/template/status', [App\Http\Controllers\Api\TemplateStatusWebHookController::class, 'handleWebhook']);


// Stripe webhook (no auth required, signature verification in controller)
Route::post('/webhooks/stripe', [App\Http\Controllers\Api\StripeWebhookController::class, 'handleWebhook'])->name('stripe.webhook');

Route::prefix('webhooks/twilio')->group(function () {
    Route::post('/status', [CallController::class, 'callStatus'])->name('twilio.call-status');
    Route::post('/voice-response', [CallController::class, 'voiceResponse'])->name('twilio.voice-response');
    Route::post('/recording', [CallController::class, 'recordingCallback'])->name('twilio.recording-callback');
    Route::post('transcription', [CallController::class, 'transcriptionCallback'])
        ->name('twilio.transcription-callback');

    Route::post('/sms', [MessageLogsController::class, 'smsWebhook'])->name('twilio.sms-webhook');
});

Route::get('/outlook/callback', [OutlookController::class, 'callback']);
Route::post('/outlook/webhook', [OutlookController::class, 'webhook'])
    ->name('outlook.webhook');

// Stripe Payment Success/Cancel (no auth required - called from Stripe redirect)
Route::prefix('v1/stripe')->group(function () {
    Route::get('/payment/success', [StripeController::class, 'paymentSuccess']);
    Route::get('/payment/cancel', [StripeController::class, 'paymentCancel']);
});



// Facebook Integration Routes
Route::prefix('facebook')->group(function () {
    // Authentication
    Route::get('/auth', [FacebookController::class, 'getAuthUrl']);
    Route::get('/callback', [FacebookController::class, 'callback']);

    // Webhook (must be POST for Facebook)
    Route::post('/webhook', [FacebookController::class, 'webhook'])->name('facebook.webhook');

    // Messaging
    Route::post('/send-message', [FacebookController::class, 'sendMessage']);

    // Leads Management
    Route::get('/leads', [FacebookController::class, 'getLeads']);
    Route::get('/lead-forms', [FacebookController::class, 'getLeadForms']);

    // Integration Management
    // Route::get('/integration', [FacebookController::class, 'getFacebookIntegration']);
    // Route::delete('/integration', [FacebookController::class, 'deleteFacebookIntegration']);
});

// Handle preflight requests
Route::get('/communities', [DropdownController::class, 'communities']);
Route::get('/designs', [DropdownController::class, 'homeDesigns']);
Route::get('/stories-options', [DropdownController::class, 'storiesOptions']);
Route::get('/sales-reps', [DropdownController::class, 'salesReps']);
Route::get('/model-status-options', [DropdownController::class, 'modelStatusOptions']);
Route::get('/gellary_categories/{type}', [DropdownController::class, 'gellaryCategories']);

// Handle preflight requests

// Handle preflight requests
Route::options('{any}', function () {
    return response()->json([], 200);
})->where('any', '.*');
