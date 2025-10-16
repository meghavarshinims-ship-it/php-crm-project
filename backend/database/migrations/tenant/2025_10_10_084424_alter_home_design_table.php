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
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {
            $table->tinyInteger('no_of_exteriors')->nullable()->after('number_of_bathrooms');

            // Series → relationship to home_design_series
            $table->unsignedBigInteger('home_design_series_id')->nullable()->after('home_design_story_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {
            $table->dropForeign(['home_design_series_id']);
            $table->dropColumn(['no_of_exteriors','home_design_story_id']);
        });
    }
};
