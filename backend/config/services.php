<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'client_id' => env('SLACK_CLIENT_ID'),
        'client_secret' => env('SLACK_CLIENT_SECRET'),
        'redirect_uri' => env('SLACK_REDIRECT_URI', 'http://localhost:8000/api/v1/slack/callback'),
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],
    'stripe' => [
    'key' => env('STRIPE_KEY'),
    'secret' => env('STRIPE_SECRET'),
    'connect_client_id' => env('STRIPE_CONNECT_CLIENT_ID'),
    'redirect_uri' => env('STRIPE_CONNECT_REDIRECT_URI', '/api/v1/stripe/connect/callback'),
    'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
],
    'google_maps' => [
        'api_key' => env('GOOGLE_MAPS_API_KEY'),
        'daily_limit' => env('GOOGLE_MAPS_DAILY_LIMIT', 2500),
    ],

    'mailgun' => [
        'domain' => env('MAILGUN_DOMAIN'),
        'secret' => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
    ],
    'twilio' => [
        'sid' => env('TWILIO_SID'),
        'token' => env('TWILIO_TOKEN'),
        'from' => env('TWILIO_FROM'),
        "api_key" => env("TWILIO_API_KEY"),
        "api_secret" => env("TWILIO_API_SECRET"),
        'app_sid' => env('TWILIO_APP_SID'),
        'whatsapp_from' => env('TWILIO_FROM_WHATSAPP'),
    ],
    'sendgrid' => [
        'api_key' => env('SENDGRID_API_KEY'),
    ],
    'meta' => [       
        // 'token' => env('META_WHATSAPP_TOKEN'),
        // 'whatsapp_from' => env('META_WHATSAPP_FROM'),
        // 'phone_number_id' => env('META_WHATSAPP_PHONE_NUMBER_ID'),
         'app_secret' => env('META_APP_SECRET'),
        // 'webhook_verify_token' => env('META_WEBHOOK_VERIFY_TOKEN'),
        // 'business_account_id' => env('META_BUSINESS_ACCOUNT_ID'),
        'version' => env('META_VERSION', 'v23.0'),
        'app_id' => env('META_APP_ID'),
    ],

    "check_email" => [
        "key" => env("MAILBOXLAYER_API")
    ],

    'abstract' => [
        'key' => env('ABSTRACT_API_KEY'),
    ],

    'google' => [
        'client_id'     => env('GOOGLE_OAUTH_CLIENT_ID'),
        'client_secret' => env('GOOGLE_OAUTH_CLIENT_SECRET'),
        'redirect'      => env('GOOGLE_OAUTH_REDIRECT'),
    ],

    "filesentry" => [
        "url" => env("FILESENTRY_URL")
    ],
    'google_email' => [
        'project_id' => env('GOOGLE_EMAIL_PROJECT_ID'),
        'client_id' => env('GOOGLE_EMAIL_CLIENT_ID'),
        'client_secret' => env('GOOGLE_EMAIL_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_EMAIL_REDIRECT_URI', '/auth/google/callback'),
    ],
    'microsoft_email' => [
        'client_id' => env('EMAIL_MICROSOFT_CLIENT_ID'),
        'client_secret' => env('EMAIL_MICROSOFT_CLIENT_SECRET'),
        'redirect' => env('EMAIL_MICROSOFT_REDIRECT_URI'),
    ],
    'microsoft' => [
        'client_id'     => env('MICROSOFT_CLIENT_ID'),
        'client_secret' => env('MICROSOFT_CLIENT_SECRET'),
        'redirect_uri'  => env('MICROSOFT_REDIRECT_URI'),
        'authority'     => env('MICROSOFT_AUTHORITY', 'https://login.microsoftonline.com/common'),
        'scope'         => env('MICROSOFT_SCOPE', 'offline_access Mail.Read Mail.Send'),
    ],
    'edifice' => [
        'base_url' => env('EDIFICE_BASE_URL', 'https://betaapp.edificecms.com'),
        'auth_endpoint' => env('EDIFICE_AUTH_ENDPOINT', '/ajax/ajax-auth.php'),
        'dashboard_endpoint' => env('EDIFICE_DASHBOARD_ENDPOINT', '/sso/index.php'),
    ],
    'facebook' => [
        'client_id' => env('FACEBOOK_CLIENT_ID'),
        'client_secret' => env('FACEBOOK_CLIENT_SECRET'),
        'redirect_uri' => env('FACEBOOK_REDIRECT_URI'),
        'verify_token' => env('FACEBOOK_VERIFY_TOKEN'),
        'scope' => env('FACEBOOK_SCOPE', 'email,pages_manage_metadata,pages_messaging,pages_read_engagement,leads_retrieval,pages_show_list'),
        'webhook_url' => env('FACEBOOK_WEBHOOK_URL'),
    ],
    
    'google_calendar' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_REDIRECT_URI'),
    ],

    'outlook_calendar' => [
        'client_id' => env('OUTLOOK_CLIENT_ID'),
        'client_secret' => env('OUTLOOK_CLIENT_SECRET'),
        'redirect_uri' => env('OUTLOOK_REDIRECT_URI', 'http://localhost:8000/api/v1/outlook-calendar/callback'),
        'authority' => 'https://login.microsoftonline.com/' . env('OUTLOOK_TENANT_ID', 'common'),
        'scope' => 'openid profile offline_access User.Read Calendars.ReadWrite OnlineMeetings.ReadWrite',
    ],

    'zoom' => [
        'client_id' => env('ZOOM_CLIENT_ID'),
        'client_secret' => env('ZOOM_CLIENT_SECRET'),
        'redirect_uri' => env('ZOOM_REDIRECT_URI', 'http://localhost:8000/api/v1/zoom/callback'),
        'account_id' => env('ZOOM_ACCOUNT_ID'), // For Server-to-Server OAuth
        'webhook_secret' => env('ZOOM_WEBHOOK_SECRET'),
    ],
    'dropbox' => [
        'client_id'     => env('DROPBOX_CLIENT_ID'),
        'client_secret' => env('DROPBOX_CLIENT_SECRET'),
        'redirect_uri'  => env('DROPBOX_REDIRECT_URI'),
    ],
];
