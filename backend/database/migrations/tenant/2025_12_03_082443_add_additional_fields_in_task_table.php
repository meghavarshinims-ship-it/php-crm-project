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
            // time of day fields for easier UI mapping
            $table->time('start_time')->nullable()->after('start_date');
            $table->time('end_time')->nullable()->after('start_time');

            // appointment id returned by calendar service
            $table->unsignedBigInteger('appointment_id')->nullable()->after('appointment_end_time');

            // optional foreign key (if you have a appointments table), otherwise omit FK
            // $table->foreign('appointment_id')->references('id')->on('appointments')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
         Schema::table('tasks', function (Blueprint $table) {
            // drop foreign if you added it above
            // $table->dropForeign(['appointment_id']);
            $table->dropColumn(['start_time', 'end_time', 'appointment_id']);
        });
    }
};
