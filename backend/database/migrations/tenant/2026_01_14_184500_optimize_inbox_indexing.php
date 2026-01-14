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
        // Optimize email_logs table
        $this->addIndexIfNotExists('email_logs', 'status', 'email_logs_status_index');
        $this->addIndexIfNotExists('email_logs', 'is_read', 'email_logs_is_read_index');
        $this->addIndexIfNotExists('email_logs', 'created_at', 'email_logs_created_at_index');
        $this->addIndexIfNotExists('email_logs', 'sent_at', 'email_logs_sent_at_index');
        $this->addIndexIfNotExists('email_logs', 'agent_id', 'email_logs_agent_id_index');
        $this->addIndexIfNotExists('email_logs', ['status', 'thread_id'], 'email_logs_status_thread_id_index');

        // Optimize message_logs table
        $this->addIndexIfNotExists('message_logs', 'loggable_id', 'message_logs_loggable_id_index');
        $this->addIndexIfNotExists('message_logs', 'created_at', 'message_logs_created_at_index');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Drop indexes from email_logs
        $this->dropIndexIfExists('email_logs', 'email_logs_status_index');
        $this->dropIndexIfExists('email_logs', 'email_logs_is_read_index');
        $this->dropIndexIfExists('email_logs', 'email_logs_created_at_index');
        $this->dropIndexIfExists('email_logs', 'email_logs_sent_at_index');
        $this->dropIndexIfExists('email_logs', 'email_logs_agent_id_index');
        $this->dropIndexIfExists('email_logs', 'email_logs_status_thread_id_index');

        // Drop indexes from message_logs
        $this->dropIndexIfExists('message_logs', 'message_logs_loggable_id_index');
        $this->dropIndexIfExists('message_logs', 'message_logs_created_at_index');
    }

    protected function addIndexIfNotExists($table, $column, $indexName)
    {
        $indexes = collect(\DB::select("SHOW INDEXES FROM {$table}"))->pluck('Key_name')->all();

        if (!in_array($indexName, $indexes)) {
            Schema::table($table, function (Blueprint $table) use ($column, $indexName) {
                $table->index($column, $indexName);
            });
        }
    }

    protected function dropIndexIfExists($table, $indexName)
    {
        $indexes = collect(\DB::select("SHOW INDEXES FROM {$table}"))->pluck('Key_name')->all();

        if (in_array($indexName, $indexes)) {
            Schema::table($table, function (Blueprint $table) use ($indexName) {
                $table->dropIndex($indexName);
            });
        }
    }
};
