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
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            // Add the new column
            $table->integer('step_order')
                ->nullable()
                ->after('sequences_id')
                ->comment('Defines the execution order of steps');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            $table->dropColumn('step_order');
        });
    }
};
