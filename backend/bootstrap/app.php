<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Http\Middleware\HandleCors;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Add CORS middleware globally
        $middleware->use([
            HandleCors::class, // Laravel's native CORS handler
        ]);

        // API middleware group
        $middleware->api(prepend: [
            \App\Http\Middleware\IdentifyTenant::class, // Custom middleware to identify tenant
           // \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        ]);

        // Register named middleware instead
        $middleware->alias([
            'permission' => \App\Http\Middleware\CheckPermission::class,
        ]);

    })
    ->withSchedule(function (Schedule $schedule) {
        // Run your outlook renew command daily
        $schedule->command('outlook:renew-subscriptions')
            ->withoutOverlapping()
            ->daily();
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
