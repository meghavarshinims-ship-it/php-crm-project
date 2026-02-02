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
        // Check if column exists before adding it to avoid errors if run multiple times or partial migrations
        if (!Schema::hasColumn('calendar_appointments', 'outlook_meeting_id')) {
            Schema::table('calendar_appointments', function (Blueprint $table) {
                // adding outlook_meeting_id column
                $table->text('outlook_meeting_id')->nullable()->after('meeting_url');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calendar_appointments', function (Blueprint $table) {
            $table->dropColumn('outlook_meeting_id');
        });
    }
};
