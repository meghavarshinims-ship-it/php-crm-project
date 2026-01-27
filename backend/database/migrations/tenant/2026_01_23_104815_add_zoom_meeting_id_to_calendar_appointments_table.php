<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('calendar_appointments', function (Blueprint $table) {
            $table->string('zoom_meeting_id')
                  ->nullable()
                  ->after('meeting_url');
        });
    }

    public function down(): void
    {
        Schema::table('calendar_appointments', function (Blueprint $table) {
            $table->dropColumn('zoom_meeting_id');
        });
    }
};
