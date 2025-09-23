<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {

            // Reorder main fields first
            $table->string('name')->change()->after('id');
            $table->string('design_code')->nullable()->change()->after('name');
            $table->string('plan_style')->nullable()->change()->after('design_code');
            $table->foreignId('status_id')->nullable()->change()->after('plan_style');
            $table->decimal('square_footage', 10, 2)->nullable()->change()->after('status_id');
            $table->decimal('number_of_bedrooms', 5, 2)->nullable()->change()->after('square_footage');
            $table->decimal('number_of_bathrooms', 5, 2)->nullable()->change()->after('number_of_bedrooms');
            $table->tinyInteger('garage_capacity')->nullable()->change()->after('number_of_bathrooms');
            $table->unsignedBigInteger('home_design_story_id')->nullable()->change()->after('garage_capacity');
            $table->decimal('starting_price', 15, 2)->nullable()->change()->after('home_design_story_id');
            $table->decimal('end_price', 15, 2)->nullable()->change()->after('starting_price');
            $table->text('plan_description')->nullable()->change()->after('end_price');
            $table->string('virtual_walkthrough')->nullable()->change()->after('plan_description');
            $table->string('video_url')->nullable()->change()->after('virtual_walkthrough');
            $table->json('communities_available_in')->nullable()->change()->after('video_url');

            // Audit fields at the end
            $table->timestamp('created_at')->nullable()->change()->after('communities_available_in');
            $table->timestamp('updated_at')->nullable()->change()->after('created_at');
            $table->timestamp('deleted_at')->nullable()->change()->after('updated_at');
            $table->tinyInteger('record_status')->nullable()->change()->after('deleted_at');
            $table->unsignedBigInteger('created_by')->nullable()->change()->after('record_status');
            $table->string('created_ip')->nullable()->change()->after('created_by');
            $table->unsignedBigInteger('updated_by')->nullable()->change()->after('created_ip');
            $table->string('updated_ip')->nullable()->change()->after('updated_by');
            $table->unsignedBigInteger('deleted_by')->nullable()->change()->after('updated_ip');
            $table->string('deleted_ip')->nullable()->change()->after('deleted_by');
        });
    }

    public function down(): void
    {
        // No action: Reordering down is usually unnecessary
    }
};
