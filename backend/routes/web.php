<?php

use App\Mail\CompanyRegistrationWelcomeMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/testemail', function () {

   // $company = App\Models\Company::first();
   // $user = App\Models\User::first();

    // return new CompanyRegistrationWelcomeMail(
    //             $company,
    //             $user
    // );

    // $email = Mail::to('nirmalgoswami247@gmail.com')->send(new CompanyRegistrationWelcomeMail(
    //             $company,
    //             $user,
    //         ));



});

// Export Contact Download From email
//----------------------------------
Route::get('/download-failed-contacts/{filename}', function ($filename) {
    $path = storage_path('app/public/' . $filename);

    if (!file_exists($path)) {
        abort(404);
    }

    return response()->download($path);
});

// Export Opportunity Download From email
//----------------------------------
Route::get('/download-failed-opportunities/{filename}', function ($filename) {
    $path = storage_path('app/public/' . $filename);

    if (!file_exists($path)) {
        abort(404);
    }

    return response()->download($path);
});
