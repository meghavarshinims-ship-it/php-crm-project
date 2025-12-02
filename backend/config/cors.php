<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => ['*'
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
