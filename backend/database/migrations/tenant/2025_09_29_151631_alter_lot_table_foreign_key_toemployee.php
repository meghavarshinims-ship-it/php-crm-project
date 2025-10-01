<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migration.
     */
    public function up(): void
    {
        Schema::table('lots', function (Blueprint $table) {
            $table->dropForeign(['sales_agent_id']);
            $table->dropColumn('sales_agent_id');
        });

        Schema::table('lots', function (Blueprint $table) {
            $table->foreignId('sales_agent_id')
                  ->nullable()
                  ->constrained('employees')
                  ->onDelete('set null');
        });
    }

    /**
     * Reverse the migration.
     */
    public function down(): void
    {
        Schema::table('lots', function (Blueprint $table) {
            $table->dropForeign(['sales_agent_id']);
            $table->dropColumn('sales_agent_id');
        });

        Schema::table('lots', function (Blueprint $table) {
            $table->foreignId('sales_agent_id')
                  ->nullable()
                  ->constrained('users')
                  ->onDelete('set null');
        });
    }
};