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
        Schema::table('calendar_appointments', function (Blueprint $table) {
            // Add individual indexes for date filtering
            $table->index('start_time', 'idx_ca_start_time');
            $table->index('end_time', 'idx_ca_end_time');

            // Add composite indexes for common filter combinations
            // Filtering by calendar and date range is very common
            $table->index(['calendar_id', 'start_time', 'end_time'], 'idx_ca_cal_start_end');
            
            // Filtering by team member and date range is also common
            $table->index(['team_member', 'start_time', 'end_time'], 'idx_ca_tm_start_end');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calendar_appointments', function (Blueprint $table) {
            $table->dropIndex('idx_ca_start_time');
            $table->dropIndex('idx_ca_end_time');
            $table->dropIndex('idx_ca_cal_start_end');
            $table->dropIndex('idx_ca_tm_start_end');
        });
    }
};
