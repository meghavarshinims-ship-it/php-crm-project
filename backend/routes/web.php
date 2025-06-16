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
