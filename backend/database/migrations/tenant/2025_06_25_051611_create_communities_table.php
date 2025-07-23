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
        Schema::create('communities', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('marketing_name')->nullable();
            $table->text('seo_keywords')->nullable();
            $table->foreignId('product_type_category_id')->nullable()->constrained('product_type_categories')->onDelete('cascade');
            $table->string('video_url')->nullable();
            $table->string('plan_style')->nullable();
            // $table->string('home_price_range')->nullable();
            $table->foreignId('price_range_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('status_id')->nullable()->constrained('statuses')->onDelete('cascade');
            $table->longText('overview')->nullable();
            $table->longText('description')->nullable();
            $table->string('phone')->nullable();
            $table->string('fax')->nullable();
            $table->string('address')->nullable();
            $table->unsignedBigInteger('country_id')->nullable();
            $table->unsignedBigInteger('state_id')->nullable();
            $table->unsignedBigInteger('city_id')->nullable();
            // $table->foreignId('country_id')->nullable()->constrained('countries')->onDelete('cascade');
            // $table->foreignId('state_id')->nullable()->constrained('states')->onDelete('cascade');
            // $table->foreignId('city_id')->nullable()->constrained('cities')->onDelete('cascade');
            $table->string('zip_code')->nullable();
            $table->foreignId('region_id')->nullable()->constrained('regions')->onDelete('cascade');
            $table->string('latitude')->nullable();
            $table->string('longitude')->nullable();
            $table->text('driving_directions')->nullable();
            $table->text('key_selling_points')->nullable();
            $table->text('community_amenities')->nullable();
            $table->string('hoa_company')->nullable();
            $table->string('hoa_due')->nullable();
            $table->string('hoa_coverage')->nullable();
            $table->string('hoa_contact')->nullable();
            $table->string('nearest_school')->nullable();
            $table->string('nearest_supermarket')->nullable();
            $table->string('hospitals')->nullable();
            $table->string('property_tax_rate')->nullable();
            $table->string('canonical_link')->nullable();
            $table->text('property_conditions_description')->nullable();
            $table->text('community_terms_description')->nullable();
            $table->defaultAuditColumns();
        });

        Schema::create('community_home_design', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_id')->constrained('communities')->cascadeOnDelete();
            $table->foreignId('home_design_id')->constrained('home_designs')->cascadeOnDelete();
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('community_community', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_id')->constrained('communities')->cascadeOnDelete();
            $table->foreignId('related_community_id')->constrained('communities')->cascadeOnDelete();
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('community_model_home', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_id')->constrained('communities')->cascadeOnDelete();
            $table->foreignId('mode_home_id')->constrained('model_homes')->cascadeOnDelete();
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('community_community_type', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_id')->constrained('communities')->cascadeOnDelete();
            $table->foreignId('community_type_id')->constrained('community_types')->cascadeOnDelete();
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('communities');
        Schema::dropIfExists('community_home_designs');
        Schema::dropIfExists('community_community');
        Schema::dropIfExists('community_model_home');
        Schema::dropIfExists('community_community_type');
    }
};
