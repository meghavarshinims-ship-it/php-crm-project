<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Step 1: Normalize existing values to match new ENUM options
        DB::statement("
            UPDATE `email_sequences_steps`
            SET `wait_for` = CASE LOWER(`wait_for`)
                WHEN 'minutes' THEN 'Minutes'
                WHEN 'minute' THEN 'Minutes'
                WHEN 'hours' THEN 'Hours'
                WHEN 'hour' THEN 'Hours'
                WHEN 'days' THEN 'Days'
                WHEN 'day' THEN 'Days'
                ELSE 'Days'
            END
        ");

        // Step 2: Safely alter ENUM column
        DB::statement("
            ALTER TABLE `email_sequences_steps`
            MODIFY `wait_for` ENUM('Minutes', 'Hours', 'Days', 'Scheduled Days')
            NOT NULL DEFAULT 'Days'
            COMMENT 'Duration type for waiting before next step'
        ");
        
    }

    public function down(): void
    {
        DB::statement("
            ALTER TABLE `email_sequences_steps`
            MODIFY `wait_for` ENUM('days', 'weeks', 'months', 'years')
            NOT NULL DEFAULT 'days'
            COMMENT 'Reverted to old duration types'
        ");
    }
};
