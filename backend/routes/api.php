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
// Route::get('/sanctum/csrf-cookie', function () {
//     return response()->json(['message' => 'CSRF cookie set']);
// });


Route::prefix('v1')->group(function () {

    // Company registration
    Route::post('/companies/register', [CompanyController::class, 'register']);
    Route::get('/companies/check-identifier/{identifier}', [CompanyController::class, 'checkIdentifier']);

    // Authentication
    Route::post('/auth/login', [AuthController::class, 'login'])->name('login');
    //Route::post('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'test']);
    // after login
    Route::middleware('auth:sanctum')->group(function () {
        // Auth routes
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout-all', [AuthController::class, 'logoutAll']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/refresh-token', [AuthController::class, 'refreshToken']);

        // Employees Routes
        Route::get('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'index']);
        Route::post('/employees', [\App\Http\Controllers\Api\EmployeeController::class, 'store']);
        Route::put('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'update']);
        Route::delete('/employees/{id}', [\App\Http\Controllers\Api\EmployeeController::class, 'destroy']);
        Route::put('/employees/{id}/terminate', [\App\Http\Controllers\Api\EmployeeController::class, 'terminate']);

        //Contacts Routes
        Route::get('/contacts', [\App\Http\Controllers\Api\ContactController::class, 'index']);
        Route::post('/contacts', [\App\Http\Controllers\Api\ContactController::class, 'store']);
        Route::put('/contacts/{id}', [\App\Http\Controllers\Api\ContactController::class, 'update']);
        Route::delete('/contacts/{id}', [\App\Http\Controllers\Api\ContactController::class, 'destroy']);
        Route::get('/contacts/{id}', [\App\Http\Controllers\Api\ContactController::class, 'show']);
        Route::post('contacts/{contact}/attachments', [\App\Http\Controllers\Api\ContactController::class, 'addAttachment']);
        Route::delete('contact-attachments/{attachment}', [\App\Http\Controllers\Api\ContactController::class, 'deleteAttachment']);
        Route::post('contacts/{contact}/tasks', [\App\Http\Controllers\Api\ContactController::class, 'createTask']);
        Route::put('contact-tasks/{task}', [\App\Http\Controllers\Api\ContactController::class, 'updateTask']);
        Route::delete('contact-tasks/{task}', [\App\Http\Controllers\Api\ContactController::class, 'deleteTask']);
        Route::post('contact-tasks/{task}/complete', [\App\Http\Controllers\Api\ContactController::class, 'markTaskCompleted']);
        Route::post('contacts/{contact}/send-sms', [\App\Http\Controllers\Api\ContactController::class, 'sendSms']);

    });
});
// Handle preflight requests
Route::options('{any}', function () {
    return response()->json([], 200);
})->where('any', '.*');
