<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [
         env('FRONTEND_URL'),
        'http://archescrm.local',
        'http://*.archescrm.local',
        'https://*.archescrm.com',
        'https://archesconstructioncrm.com',
        'https://*.archesconstructioncrm.com',
        'http://archescrm.local/*',
        

    ],
    'allowed_origins_patterns' => [
        //'https://archescrm.local/*',  // For subdomains
    ],
    'allowed_headers' => ['*'],
    'allowed_origins' => ['*'], 
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
