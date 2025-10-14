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
        Schema::table('calendar_appointments', function (Blueprint $table) {
            $table->boolean('reminder_enabled')->default(true)->after('status');
            $table->integer('reminder_before_minutes')->default(30)->after('reminder_enabled');; // e.g., 30 minutes before
            $table->string('reminder_type', 50)->nullable()->after('reminder_before_minutes'); // email, notifica

        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
       schema::table('calendar_appointments', function (Blueprint $table) {
            $table->dropColumn(['reminder_enabled', 'reminder_before_minutes', 'reminder_type']);
        });
    }
};
