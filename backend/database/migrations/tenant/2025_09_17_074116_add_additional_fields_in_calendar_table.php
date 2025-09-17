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
            if (!Schema::hasColumn('calendars', 'logo')) {
                $table->string('logo')->nullable()->after('description'); // store logo path or URL
            }

            if (!Schema::hasColumn('calendars', 'type')) {
                $table->string('type')->nullable()->after('logo'); // e.g., personal, team, etc.
            }

            if (!Schema::hasColumn('calendars', 'meeting_colour')) {
                $table->string('meeting_colour', 50)->nullable()->after('type'); // hex or color name
            }

            if (!Schema::hasColumn('calendars', 'widget_shape')) {
                $table->string('widget_shape', 50)->nullable()->after('meeting_colour'); // e.g., square, round
            }

            if (!Schema::hasColumn('calendars', 'slot_interval')) {
                $table->time('slot_interval')->nullable()->after('meeting_duration');
            }

        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calendars', function (Blueprint $table) {
            if (Schema::hasColumn('calendars', 'logo')) {
                $table->dropColumn('logo');
            }

            if (Schema::hasColumn('calendars', 'type')) {
                $table->dropColumn('type');
            }

            if (Schema::hasColumn('calendars', 'meeting_colour')) {
                $table->dropColumn('meeting_colour');
            }

            if (Schema::hasColumn('calendars', 'widget_shape')) {
                $table->dropColumn('widget_shape');
            }

            if (Schema::hasColumn('calendars', 'slot_interval')) {
                $table->dropColumn('slot_interval');
            }
        });
    }
};
