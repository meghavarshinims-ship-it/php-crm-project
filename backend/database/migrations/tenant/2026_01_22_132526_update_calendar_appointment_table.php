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
            $table->string('meeting_url', 1024)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('calendar_appointments', function (Blueprint $table) {
            // revert to previous length (adjust if your old length was different)
            $table->string('meeting_url', 255)->nullable()->change();
        });
    }
};
