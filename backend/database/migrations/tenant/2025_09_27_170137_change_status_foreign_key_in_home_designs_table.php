<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;


return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $fkName = DB::connection('tenant')->selectOne("
            SELECT CONSTRAINT_NAME as fk_name
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'home_designs'
              AND COLUMN_NAME = 'status_id'
              AND REFERENCED_TABLE_NAME IS NOT NULL
            LIMIT 1
        ");

        if ($fkName && $fkName->fk_name) {
            DB::connection('tenant')->statement(
                "ALTER TABLE home_designs DROP FOREIGN KEY {$fkName->fk_name}"
            );
        }

        // 🔹 Now update the column & add the new FK
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {
            $table->foreignId('status_id')
                ->nullable()
                ->change()
                ->constrained('home_design_status')
                ->onDelete('cascade')
                ->comment('References home_design_status table');
        });
        

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {
            // Drop the foreign key constraint
            $table->dropForeign(['status_id']);

            // Revert back to referencing statuses table
            $table->foreignId('status_id')
                ->nullable()
                ->change()
                ->constrained('statuses')
                ->onDelete('cascade')
                ->comment('References statuses table');
        });
    }
};
