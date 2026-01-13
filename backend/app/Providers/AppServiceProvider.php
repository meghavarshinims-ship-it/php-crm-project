<?php

namespace App\Providers;

use App\Helpers\MigrationMacros;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;
use Illuminate\Support\Facades\Schema;
use App\Models\PersonalAccessToken;
use App\Models\Tenant\Lot;
use App\Observers\LotObserver;
use Spatie\MediaLibrary\Support\PathGenerator\PathGenerator;
use App\MediaLibrary\PathGenerator\TenantPathGenerator;
use App\Services\Contracts\InvoiceServiceInterface;
use App\Services\InvoiceService;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
            $this->app->bind(InvoiceServiceInterface::class, InvoiceService::class);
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
        \App\Models\Tenant\Contact::observe(\App\Observers\ContactObserver::class);
        \App\Models\Tenant\Employee::observe(\App\Observers\EmployeeObserver::class);
        \App\Models\Tenant\Opportunity::observe(\App\Observers\OpportunityObserver::class);

        $this->app->bind(PathGenerator::class, function () {
            return new TenantPathGenerator();
        });
    }
}
