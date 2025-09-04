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
        Schema::table('companies', function (Blueprint $table) {
            $table->string("logo")->nullable();
            $table->string("friendly_business_name")->nullable();
            $table->string("business_website")->nullable();
            $table->string("business_niche")->nullable();

            $table->foreignId('city_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('country_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('state_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('timezone_id')->nullable()->constrained()->onDelete('cascade');
            $table->string('zip_code')->nullable();

            // $table->string('first_name')->nullable();
            // $table->string('last_name')->nullable();
            // $table->string('representative_email')->nullable();
            // $table->string('job_position')->nullable();
            // $table->string('phone_no_country_code')->nullable();

            $table->foreignId('business_type_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('business_industry_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('business_registration_type_id')->nullable()->constrained()->onDelete('cascade');
            $table->boolean("is_business_not_registered")->default(false);
            $table->string('business_registration_no')->nullable();
        });

        Schema::create('company_business_region', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->onDelete('cascade');
            $table->foreignId('business_region_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn([
                "logo",
                "friendly_business_name",
                "business_website",
                "business_niche",
                "city_id",
                "country_id",
                "state_id",
                "timezone_id",
                "first_name",
                "last_name",
                "representative_email",
                "job_position",
                "phone_no_country_code",
                "business_type_id",
                "business_industry_id",
                "business_registration_type_id",
                "business_registration_no",
                "is_business_not_registered"
            ]);
        });

        Schema::dropIfExists('company_business_region');
    }
};
