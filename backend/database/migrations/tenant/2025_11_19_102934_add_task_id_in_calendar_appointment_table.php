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
            $table->unsignedBigInteger('task_id')->nullable()->after('contact_id');

            $table->foreign('task_id')
                ->references('id')
                ->on('tasks')
                ->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calendar_appointment', function (Blueprint $table) {
            //
        });
    }
};
