<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {

            // Basic Information
            $table->string('design_code')->nullable()->after('name'); // Alpha numeric
            $table->string('plan_style')->nullable()->after('design_code'); // property_type replacement
            $table->foreignId('status_id')->nullable()->constrained('statuses')->onDelete('cascade')->after('plan_style');

            // Dimensions
            $table->decimal('square_footage', 10, 2)->nullable()->after('status_id');
            $table->decimal('number_of_bedrooms', 5, 2)->nullable()->after('square_footage');
            $table->decimal('number_of_bathrooms', 5, 2)->nullable()->after('number_of_bedrooms');
            $table->tinyInteger('garage_capacity')->nullable()->after('number_of_bathrooms');

            // Stories → relationship to home_design_stories
            $table->unsignedBigInteger('home_design_story_id')->nullable()->after('garage_capacity');

            // Pricing
            $table->decimal('starting_price', 15, 2)->nullable()->after('home_design_story_id');
            $table->decimal('end_price', 15, 2)->nullable()->after('starting_price');

            // Description & Media
            $table->text('plan_description')->nullable()->after('end_price');
            $table->string('virtual_walkthrough')->nullable()->after('plan_description');
            $table->string('video_url')->nullable()->after('virtual_walkthrough');

            // Communities → JSON list of available communities
            $table->json('communities_available_in')->nullable()->after('video_url');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {
            $table->dropForeign(['status_id']);
            $table->dropColumn([
                'design_code',
                'plan_style',
                'status_id',
                'square_footage',
                'number_of_bedrooms',
                'number_of_bathrooms',
                'garage_capacity',
                'home_design_story_id',
                'starting_price',
                'end_price',
                'plan_description',
                'virtual_walkthrough',
                'video_url',
                'communities_available_in'
            ]);
        });
    }
};
