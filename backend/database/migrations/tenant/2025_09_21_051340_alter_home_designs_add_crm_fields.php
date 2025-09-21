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
            // Rename column plan_style → product_type
            if (Schema::hasColumn('home_designs', 'plan_style')) {
                $table->renameColumn('plan_style', 'product_type');
            }

            // Add foreign key to home_design_stories
            if (Schema::hasColumn('home_designs', 'home_design_story_id')) {
                $table->foreign('home_design_story_id')
                    ->references('id')
                    ->on('home_design_stories')
                    ->onDelete('cascade');
            }

            // Remove communities_available_in column
            if (Schema::hasColumn('home_designs', 'communities_available_in')) {
                $table->dropColumn('communities_available_in');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {
            // Drop foreign key
            $table->dropForeign(['home_design_story_id']);

            // Rename column back product_type → plan_style
            if (Schema::hasColumn('home_designs', 'product_type')) {
                $table->renameColumn('product_type', 'plan_style');
            }

            // Recreate communities_available_in column
            if (!Schema::hasColumn('home_designs', 'communities_available_in')) {
                $table->json('communities_available_in')->nullable()->after('video_url');
            }
        });
    }
};
