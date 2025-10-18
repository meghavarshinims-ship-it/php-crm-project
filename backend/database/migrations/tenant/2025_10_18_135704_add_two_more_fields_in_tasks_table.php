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
        Schema::table('tasks', function (Blueprint $table) {
            // Add assigned_to (nullable)
            $table->unsignedBigInteger('assigned_to')->nullable()->after('agent_id');
            $table->foreign('assigned_to')
                ->references('id')
                ->on('employees')
                ->onDelete('set null');

            // Add due_time (nullable)
            $table->time('due_time')->nullable()->after('due_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropForeign(['assigned_to']);
            $table->dropColumn(['assigned_to', 'due_time']);
        });
    }
};
