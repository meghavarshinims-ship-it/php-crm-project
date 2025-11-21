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
        Schema::table('google_drive_integrations', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id')->default(0)->after('id');
        });

        Schema::table('filesentries', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id')->default(0)->after('id');
        });

        Schema::table('media_storage_settings', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id')->default(0)->after('id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        
        Schema::table('google_drive_integrations', function (Blueprint $table) {
            $table->dropColumn('user_id');
        });

        Schema::table('filesentries', function (Blueprint $table) {
            $table->dropColumn('user_id');
        });

        Schema::table('media_storage_settings', function (Blueprint $table) {
            $table->dropColumn('user_id');
        });

    }
};
