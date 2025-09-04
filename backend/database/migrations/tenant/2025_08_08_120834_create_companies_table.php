<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('companies', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedBigInteger('company_id')->nullable();

            $table->string('name')->nullable();
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->text('address')->nullable();

            $table->string("logo")->nullable();
            $table->string("friendly_business_name")->nullable();
            $table->string("business_website")->nullable();
            $table->string("business_niche")->nullable();

            $table->unsignedBigInteger('country_id')->nullable();
            $table->unsignedBigInteger('state_id')->nullable();
            $table->unsignedBigInteger('city_id')->nullable();
            $table->unsignedBigInteger('timezone_id')->nullable();
            $table->string('zip_code')->nullable();

            // $table->string('first_name')->nullable();
            // $table->string('last_name')->nullable();
            // $table->string('representative_email')->nullable();
            // $table->string('job_position')->nullable();
            // $table->string('phone_no_country_code')->nullable();

            $table->unsignedBigInteger('business_type_id')->nullable();
            $table->unsignedBigInteger('business_industry_id')->nullable();
            $table->unsignedBigInteger('business_registration_type_id')->nullable();
            $table->boolean("is_business_not_registered")->default(false);
            $table->string('business_registration_no')->nullable();

            $table->defaultAuditColumns();
        });

        Schema::create('company_business_region', function (Blueprint $table) {
            $table->id();
            $table->uuid('company_id');
            // $table->foreign('company_id')->references('id')->on('companies')->onDelete('cascade');
            $table->unsignedBigInteger('business_region_id');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('companies');
        Schema::dropIfExists('company_business_region');
    }
};
