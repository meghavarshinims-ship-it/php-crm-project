<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\AuthController;

Route::get('/test', function (Request $request) {
    return response()->json([
        'success' => true,
        'message' => 'API works',

    ]);
});
Route::get('/sanctum/csrf-cookie', function () {
        return response()->json(['message' => 'CSRF cookie set']);
});


Route::prefix('v1')->group(function () {



    // Company registration
    Route::post('/companies/register', [CompanyController::class, 'register']);
    Route::get('/companies/check-subdomain/{subdomain}', [CompanyController::class, 'checkSubdomain']);

    // Authentication
    Route::post('/auth/login', [AuthController::class, 'login']);

    // after login
    Route::middleware('auth:sanctum')->prefix('v1')->group(function () {
    // Auth routes
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout-all', [AuthController::class, 'logoutAll']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/refresh-token', [AuthController::class, 'refreshToken']);

        // Other protected routes...
    });
});
// Handle preflight requests
Route::options('{any}', function () {
    return response()->json([], 200);
})->where('any', '.*');

