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
        Schema::create('notification_triggers', function (Blueprint $table) {
            $table->id();
            $table->string('column_name')->nullable()->comment('Column name in opportunity table to monitor (e.g. status, stage)');
            $table->string('sent_type')->nullable()->comment('Type of notification (e.g. Email, SMS, WhatsApp)');
            $table->boolean('recursive')->default(false)->comment('Whether the notification is recursive');
            $table->unsignedBigInteger('employee_id')->nullable()->comment('Reference to employees table');
            $table->integer('days')->nullable()->comment('Days of delay or specific day count');
            $table->defaultAuditColumns();
            
            // Foreign key to employees table
            $table->foreign('employee_id')->references('id')->on('employees')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notification_triggers');
    }
};
