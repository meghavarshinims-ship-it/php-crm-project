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
            $table->text('visiting_hours')->nullable();
            $table->longText('marketing_description')->nullable();
            $table->string('virtual_tour_url')->nullable();
            $table->string('video_url')->nullable();
            $table->tinyInteger('is_model_home')->default(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lots', function (Blueprint $table) {
            $table->dropColumn(['visiting_hours','marketing_description','virtual_tour_url',
            'video_url','is_model_home']);
        });
    }
};
