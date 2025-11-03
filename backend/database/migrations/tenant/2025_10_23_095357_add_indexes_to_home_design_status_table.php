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
        Schema::table('home_design_status', function (Blueprint $table) {

            $table->index('deleted_at', 'idx_home_design_status_deleted_at');

            $table->index('record_status', 'idx_home_design_status_record_status');

            $table->index(['deleted_at', 'record_status'], 'idx_home_design_status_deleted_record');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('home_design_status', function (Blueprint $table) {
            $table->dropIndex('idx_home_design_status_deleted_at');
            $table->dropIndex('idx_home_design_status_record_status');
            $table->dropIndex('idx_home_design_status_deleted_record');
        });
    }
};
