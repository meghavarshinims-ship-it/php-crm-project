<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // ✅ Check if column doesn’t already exist
        Schema::table('pipeline_user', function (Blueprint $table) {
            if (!Schema::hasColumn('pipeline_user', 'record_status')) {
                $table->boolean('record_status')
                      ->default(true)
                      ->after('added_by');
            }
        });
    }

    public function down(): void
    {
        Schema::table('pipeline_user', function (Blueprint $table) {
            if (Schema::hasColumn('pipeline_user', 'record_status')) {
                $table->dropColumn('record_status');
            }
        });
    }
};
