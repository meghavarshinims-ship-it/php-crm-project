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
            $table->boolean('reminder_sent')->default(false)->after('end_time');
            $table->timestamp('reminder_sent_at')->nullable()->after('reminder_sent');
            $table->string('person_address')->nullable()->after('reminder_sent_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calendar_appointments', function (Blueprint $table) {
            $table->dropColumn(['reminder_sent', 'reminder_sent_at', 'person_address']);
        });
    }
};
