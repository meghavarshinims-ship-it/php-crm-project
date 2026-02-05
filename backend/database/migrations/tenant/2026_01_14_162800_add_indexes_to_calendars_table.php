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
        Schema::connection('tenant')->table('calendars', function (Blueprint $table) {
            // Index for filtering by custom_url (unique lookup)
            $table->index('custom_url', 'idx_custom_url');
            
            // Index for filtering by unique_id
            $table->index('unique_id', 'idx_unique_id');
            
            // Index for filtering by team_member_id
            $table->index('team_member_id', 'idx_team_member_id');
            
            // Index for filtering by timezone_id
            // $table->index('timezone_id', 'idx_timezone_id');
            
            // Index for filtering by status
            $table->index('status', 'idx_status');
            
            // Index for filtering archived calendars
            // $table->index('is_archive', 'idx_is_archive');
            
            // Composite index for active, non-archived calendars
            $table->index(['status', 'is_archive'], 'idx_status_archive');
            
            // Composite index for sorting by created_at
            $table->index(['created_at', 'id'], 'idx_created_at_id');
            
            // Index for soft deletes
            $table->index('deleted_at', 'idx_deleted_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->table('calendars', function (Blueprint $table) {
            $table->dropIndex('idx_custom_url');
            $table->dropIndex('idx_unique_id');
            $table->dropIndex('idx_team_member_id');
            // $table->dropIndex('idx_timezone_id');
            $table->dropIndex('idx_status');
            // $table->dropIndex('idx_is_archive');
            $table->dropIndex('idx_status_archive');
            $table->dropIndex('idx_created_at_id');
            $table->dropIndex('idx_deleted_at');
        });
    }
};
