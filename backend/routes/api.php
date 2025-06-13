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

Route::prefix('v1')->group(function () {
    // Company registration
    Route::post('/companies/register', [CompanyController::class, 'register']);
    Route::get('/companies/check-subdomain/{subdomain}', [CompanyController::class, 'checkSubdomain']);

    // Authentication
    Route::post('/auth/login', [AuthController::class, 'login']);
});

// Route::get('/user', function (Request $request) {
//     return $request->user();
// })->middleware('auth:sanctum');
