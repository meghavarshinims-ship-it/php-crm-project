<?php

namespace App\Services;

use OwenIt\Auditing\Contracts\UserResolver;

class AuditUserResolver implements UserResolver
{
    public static function resolve()
    {
        // You can extend this to add logging or fallback, if needed
        return auth()->user();
    }
}