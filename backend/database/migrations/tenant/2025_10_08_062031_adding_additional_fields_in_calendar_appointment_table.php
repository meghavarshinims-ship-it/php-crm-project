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
            $table->string('meeting_location')->nullable()->after('additional_info');
            $table->string('meeting_url')->nullable()->after('meeting_location');
        });

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calendar_appointments', function (Blueprint $table) {
            $table->dropColumn(['meeting_location', 'meeting_url']);
        });
    }
};
