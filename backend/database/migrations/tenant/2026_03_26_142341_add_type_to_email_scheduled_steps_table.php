<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Update Configuration Table (email_sequences_steps)
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            // Clean up redundant lowercase column if it exists from a previous failed attempt
            if (Schema::hasColumn('email_sequences_steps', 'email_sequences_step_id')) {
                // Drop the old constraint if it exists (it was named 'fk_ess_parent_step' in the previous attempt)
                $table->dropForeign('fk_ess_parent_step');
                $table->dropColumn('email_sequences_step_id');
            }

            if (!Schema::hasColumn('email_sequences_steps', 'reply')) {
                $table->json('reply')->nullable()->after('content');
            }

            if (!Schema::hasColumn('email_sequences_steps', 'EmailSequencesStep_id')) {
                $table->unsignedBigInteger('EmailSequencesStep_id')
                    ->nullable()
                    ->after('reply');
            }

            // Add foreign key to the correctly-cased column
            $table->foreign('EmailSequencesStep_id', 'fk_ess_parent_step')
                ->references('id')
                ->on('email_sequences_steps')
                ->nullOnDelete();
        });

        // 2. Update Execution Table (email_scheduled_steps)
        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            if (!Schema::hasColumn('email_scheduled_steps', 'type')) {
                $table->string('type', 50)->nullable()->after('sequences_steps_id');
            }

            // Indexes for better performance - using safe closures or checks isn't directly supported for indexes in Schema,
            // but we can catch exceptions if needed. For now, we assume these are missing since scheduled_id failed previously.
            try { $table->index('scheduled_id'); } catch (\Exception $e) {}
            try { $table->index('sequences_steps_id'); } catch (\Exception $e) {}
            try { $table->index('email_sent'); } catch (\Exception $e) {}
            try { $table->index('execution_datetime'); } catch (\Exception $e) {}
            try { $table->index('type'); } catch (\Exception $e) {}
            try { $table->index('record_status'); } catch (\Exception $e) {}

            // Composite index (important for cron query)
            try {
                $table->index(
                    ['email_sent', 'record_status', 'execution_datetime'],
                    'idx_ess_cron_fetch'
                );
            } catch (\Exception $e) {}
        });
    }

    public function down(): void
    {
        // 1. Rollback Execution Table (email_scheduled_steps)
        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            $table->dropIndex(['idx_ess_cron_fetch']);
            $table->dropIndex(['scheduled_id']);
            $table->dropIndex(['sequences_steps_id']);
            $table->dropIndex(['email_sent']);
            $table->dropIndex(['execution_datetime']);
            $table->dropIndex(['type']);
            $table->dropIndex(['record_status']);
            $table->dropColumn('type');
        });

        // 2. Rollback Configuration Table (email_sequences_steps)
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            $table->dropForeign('fk_ess_parent_step');
            $table->dropColumn(['reply', 'EmailSequencesStep_id']);
        });
    }
};
