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
            $table->string('appointment_source')->nullable()->after('end_time')->comment('Source of appointment like calendar, contact, etc.');
            $table->unsignedBigInteger('opportunity_id')->nullable()->after('appointment_source')->comment('Linked opportunity');
            
        });
        
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
