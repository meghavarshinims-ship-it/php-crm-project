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
        Schema::table('calendars', function (Blueprint $table) {
            if (!Schema::hasColumn('calendars', 'is_archive')) {
                $table->boolean('is_archive')->default(0)->after('status');
            }

            if (!Schema::hasColumn('calendars', 'timezone_id')) {
                $table->unsignedBigInteger('timezone_id')->nullable()->after('is_archive');
            }
        });
    }

    public function down(): void
    {
        Schema::table('calendars', function (Blueprint $table) {
            if (Schema::hasColumn('calendars', 'is_archive')) {
                $table->dropColumn('is_archive');
            }

            if (Schema::hasColumn('calendars', 'timezone_id')) {
                $table->dropColumn('timezone_id');
            }
        });
    }
};
