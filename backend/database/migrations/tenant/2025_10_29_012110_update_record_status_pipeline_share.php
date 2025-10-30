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
        Schema::table('pipeline_user', function (Blueprint $table) {
            $table->boolean('record_status')
                  ->default(true)
                  ->after('added_by'); // place it after owner_id (optional)
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pipeline_user', function (Blueprint $table) {
            $table->dropColumn('record_status');
        });
    }
};
