<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {

            // Add columns
            $table->json('reply')->nullable()->after('content');

            $table->unsignedBigInteger('email_sequences_step_id')
                ->nullable()
                ->after('reply');

            // Self-referencing foreign key
            $table->foreign('email_sequences_step_id', 'fk_ess_parent_step')
                ->references('id')
                ->on('email_sequences_steps')
                ->nullOnDelete();

            // Indexes
            $table->index('scheduled_id');
            $table->index('sequences_steps_id');
            $table->index('email_sent');
            $table->index('execution_datetime');
            $table->index('type');
            $table->index('record_status');

            // Composite index (important for cron query)
            $table->index(
                ['email_sent', 'record_status', 'execution_datetime'],
                'idx_ess_cron_fetch'
            );
        });
    }

    public function down(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {

            // Drop foreign key first
            $table->dropForeign('fk_ess_parent_step');

            // Drop indexes
            $table->dropIndex('idx_ess_cron_fetch');
            $table->dropIndex(['scheduled_id']);
            $table->dropIndex(['sequences_steps_id']);
            $table->dropIndex(['email_sent']);
            $table->dropIndex(['execution_datetime']);
            $table->dropIndex(['type']);
            $table->dropIndex(['record_status']);

            // Drop columns
            $table->dropColumn(['reply', 'email_sequences_step_id']);
        });
    }
};
