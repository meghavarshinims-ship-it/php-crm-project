<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::connection('tenant')->table('home_designs', function (Blueprint $table) {
            // First, drop the existing foreign key constraint
            $table->dropForeign(['status_id']);

            // Then change the column to reference home_design_status table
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
