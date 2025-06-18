<?php

return [
    /*
    |--------------------------------------------------------------------------
    | cPanel Configuration
    |--------------------------------------------------------------------------
    |
    | Configuration for cPanel API integration (Production Only)
    | These settings are ignored in local environment
    |
    */

    'url' => env('CPANEL_URL'),

    'username' => env('CPANEL_USERNAME'),

    'password' => env('CPANEL_PASSWORD'),

    /*
    |--------------------------------------------------------------------------
    | cPanel API Settings
    |--------------------------------------------------------------------------
    */

    'timeout' => env('CPANEL_TIMEOUT', 30),

    'verify_ssl' => env('CPANEL_VERIFY_SSL', true),

    /*
    |--------------------------------------------------------------------------
    | Environment Detection
    |--------------------------------------------------------------------------
    */

    'force_production' => env('CPANEL_FORCE_PRODUCTION', false),

    'force_local' => env('CPANEL_FORCE_LOCAL', false),

    /*
    |--------------------------------------------------------------------------
    | Database Settings
    |--------------------------------------------------------------------------
    */

    'database_prefix' => env('CPANEL_DB_PREFIX', ''), // Usually your cPanel username

    'max_database_name_length' => 64, // MySQL limit

    'max_username_length' => 16, // cPanel limit

    /*
    |--------------------------------------------------------------------------
    | Local Development Settings
    |--------------------------------------------------------------------------
    */

    'local' => [
        'subdomain_storage_path' => storage_path('app/subdomains'),
        'subdomain_domain' => env('LOCAL_SUBDOMAIN_DOMAIN', 'localhost'),
        'create_subdomain_files' => env('LOCAL_CREATE_SUBDOMAIN_FILES', true),
    ],

    /*
    |--------------------------------------------------------------------------
    | Production Settings
    |--------------------------------------------------------------------------
    */

    'production' => [
        'auto_setup_subdomain_files' => env('CPANEL_AUTO_SETUP_FILES', true),
        'subdomain_document_root' => env('SUB_DOMAIN_DOCUMENT_ROOT'),
        'subdomain_document_root_prefix' => 'public_html/',
        'files_to_copy' => ['index.php', '.htaccess'],
    ],
];
