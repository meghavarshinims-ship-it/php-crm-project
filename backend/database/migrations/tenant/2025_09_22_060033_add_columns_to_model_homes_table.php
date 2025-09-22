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
        Schema::table('model_homes', function (Blueprint $table) {
            $table->enum('stories', ['one_story', 'two_story', 'multi_level'])
                  ->default('one_story')
                  ->change();

            $table->renameColumn('community', 'community_id');
            $table->unsignedBigInteger('community_id')->change();

            $table->renameColumn('status', 'model_status');
            $table->enum('status', ['active', 'inactive'])->default('active')->after('model_status');
            
            // Associated Design Name (foreign key to designs table if exists)
            $table->unsignedBigInteger('design_id')->nullable()->after('community_id');

            // Visiting Hours (JSON format for weekdays & timings)
            $table->json('visiting_hours')->nullable()->after('status');

            // Contact Person (Sales Rep dropdown, assume employees table)
            $table->unsignedBigInteger('sales_rep_id')->nullable()->after('visiting_hours');

            // Marketing fields
            $table->longText('marketing_description')->nullable()->after('sales_rep_id');
            $table->string('virtual_tour_url')->nullable()->after('marketing_description');
            $table->string('video_url')->nullable()->after('virtual_tour_url');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            $table->tinyInteger('stories')->default(1)->change();
            $table->string('community_id')->change();
            $table->renameColumn('community_id', 'community');
            $table->renameColumn('model_status', 'status');
            $table->dropColumn([
                'design_id',
                'visiting_hours',
                'sales_rep_id',
                'marketing_description',
                'virtual_tour_url',
                'video_url'
            ]);
        });
    }
};
