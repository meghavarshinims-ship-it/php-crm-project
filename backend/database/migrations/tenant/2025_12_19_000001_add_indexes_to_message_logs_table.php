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
        Schema::table('message_logs', function (Blueprint $table) {
            // Add index on direction for filtering incoming/outgoing messages
            $table->index('direction', 'message_logs_direction_index');
            
            // Add index on type for filtering SMS/WhatsApp messages
            $table->index('type', 'message_logs_type_index');
            
            // Add index on is_read for filtering read/unread messages
            $table->index('is_read', 'message_logs_is_read_index');
            
            // Add composite index for common queries
            $table->index(['direction', 'type'], 'message_logs_direction_type_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('message_logs', function (Blueprint $table) {
            $table->dropIndex('message_logs_direction_index');
            $table->dropIndex('message_logs_type_index');
            $table->dropIndex('message_logs_is_read_index');
            $table->dropIndex('message_logs_direction_type_index');
        });
    }
};
