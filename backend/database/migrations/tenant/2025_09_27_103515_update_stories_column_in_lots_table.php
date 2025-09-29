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
        Schema::table('lots', function (Blueprint $table) {
            // Drop the enum column
            $table->dropColumn('stories');
        });

        Schema::table('lots', function (Blueprint $table) {
            // Add the foreign key column
            $table->unsignedBigInteger('home_design_story_id')->nullable()->after('garage_capacity');

            $table->foreign('home_design_story_id')
                ->references('id')
                ->on('home_design_stories')
                ->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lots', function (Blueprint $table) {
            // Drop the foreign key and column
            $table->dropForeign(['home_design_story_id']);
            $table->dropColumn('home_design_story_id');

            // Restore the enum column
            $table->enum('stories', ['one_story', 'two_story', 'multi_level'])->nullable();
        });
    }
};
