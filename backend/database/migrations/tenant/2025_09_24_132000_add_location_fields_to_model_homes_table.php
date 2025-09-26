<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            $table->unsignedBigInteger('city_id')->nullable()->after('community_id');
            $table->unsignedBigInteger('state_id')->nullable()->after('city_id');
            $table->unsignedBigInteger('country_id')->nullable()->after('state_id');
            $table->string('zip_code', 20)->nullable()->after('country_id');
        });
    }

    public function down(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            $table->dropColumn(['city_id', 'state_id', 'country_id', 'zip_code']);
        });
    }
};