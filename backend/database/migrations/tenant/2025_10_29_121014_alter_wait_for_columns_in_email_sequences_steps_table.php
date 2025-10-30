<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Check and alter columns if they already exist
        if (Schema::hasColumn('email_sequences_steps', 'wait_for')) {
            DB::statement("
                ALTER TABLE `email_sequences_steps`
                MODIFY `wait_for` ENUM('days', 'weeks', 'months', 'years')
                NOT NULL DEFAULT 'days'
                COMMENT 'Duration type for waiting before next step'
            ");
        }

        if (Schema::hasColumn('email_sequences_steps', 'wait_for_duration')) {
            DB::statement("
                ALTER TABLE `email_sequences_steps`
                MODIFY `wait_for_duration` DECIMAL(8,2)
                NOT NULL DEFAULT 0
                COMMENT 'Numeric value of wait duration based on wait_for'
            ");
        }
    }

    public function down(): void
    {
        // Optional: revert to old definitions or leave as is
        // If you want to revert:
        // DB::statement("ALTER TABLE `email_sequences_steps` MODIFY `wait_for` VARCHAR(255) NULL");
        // DB::statement("ALTER TABLE `email_sequences_steps` MODIFY `wait_for_duration` INT NULL");
    }
};
