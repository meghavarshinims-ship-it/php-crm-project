<?php

namespace App\Providers;

use App\Helpers\MigrationMacros;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;
use Illuminate\Support\Facades\Schema;
use App\Models\PersonalAccessToken;
use App\Models\Tenant\Lot;
use App\Observers\LotObserver;
class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);
        Schema::defaultStringLength(191);
        MigrationMacros::register();
        Lot::observe(LotObserver::class);
    }
}
