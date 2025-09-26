<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            $table->integer('mode_home_id')->nullable()->change();
            $table->string('name')->nullable()->change();
            $table->string('floor_plan')->nullable()->change();
            $table->unsignedBigInteger('community_id')->nullable()->change();
            $table->unsignedBigInteger('city_id')->nullable()->change();
            $table->unsignedBigInteger('state_id')->nullable()->change();
            $table->unsignedBigInteger('country_id')->nullable()->change();
            $table->string('zip_code')->nullable()->change();
            $table->unsignedBigInteger('design_id')->nullable()->change();
            $table->string('model_status')->nullable()->change();
            $table->tinyInteger('status')->nullable()->change();
            $table->text('visiting_hours')->nullable()->change();
            $table->unsignedBigInteger('sales_rep_id')->nullable()->change();
            $table->longText('marketing_description')->nullable()->change();
            $table->string('virtual_tour_url')->nullable()->change();
            $table->string('video_url')->nullable()->change();
            $table->string('home_address')->nullable()->change();
            $table->string('region')->nullable()->change();
            $table->decimal('latitude', 10, 7)->nullable()->change();
            $table->decimal('longitude', 10, 7)->nullable()->change();
            $table->integer('area_sqft')->nullable()->change();
            $table->integer('bedrooms')->nullable()->change();
            $table->integer('bathrooms')->nullable()->change();
            $table->integer('garage_capacity')->nullable()->change();
            $table->integer('stories')->nullable()->change();
            $table->string('lot_size')->nullable()->change();
            $table->timestamp('deleted_at')->nullable()->change();
            $table->tinyInteger('record_status')->nullable()->change();
            $table->unsignedBigInteger('created_by')->nullable()->change();
            $table->string('created_ip')->nullable()->change();
            $table->unsignedBigInteger('updated_by')->nullable()->change();
            $table->string('updated_ip')->nullable()->change();
            $table->unsignedBigInteger('deleted_by')->nullable()->change();
            $table->string('deleted_ip')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            // If needed, revert back (you can remove ->nullable()->change())
        });
    }
};