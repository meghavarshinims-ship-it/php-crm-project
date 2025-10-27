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
        Schema::table('home_design_stories', function (Blueprint $table) {

            $table->index('deleted_at', 'idx_deleted_at');
            $table->index(['deleted_at', 'record_status'], 'idx_deleted_status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('home_design_stories', function (Blueprint $table) {
            $table->dropIndex('idx_deleted_at');
            $table->dropIndex('idx_deleted_status');
        });
    }
};
