<?php

namespace App\Providers;

use Illuminate\Support\Facades\View;
use Illuminate\Support\Facades\Request;
use Illuminate\Support\ServiceProvider;

class MailViewServiceProvider extends ServiceProvider
{
    public function boot()
    {
        View::composer('vendor.mail.html.*', function ($view) {

            $origin = request()->header('Origin');

            $view->with('brandUrl', $origin ?? config('app.url'));
            $view->with('brandLogo', ($origin ?? config('app.url')) . '/storage/domain_logos/goBuildIcon.png');
        });
    }
}
