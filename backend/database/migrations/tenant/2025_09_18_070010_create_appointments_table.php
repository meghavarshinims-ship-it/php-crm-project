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
        Schema::create('calendar_appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('calendar_id')->constrained()->onDelete('cascade');

            // Public booking fields
            $table->string('first_name')->nullable();
            $table->string('last_name')->nullable();
            $table->string('email')->nullable();
            $table->string('phone')->nullable();

            // Common fields
            $table->dateTime('start_time');
            $table->dateTime('end_time');
            $table->text('additional_info')->nullable();

            // Internal booking fields
            $table->string('appointment_title')->nullable();
            $table->unsignedBigInteger('team_member')->nullable();
            $table->unsignedBigInteger('contact_id')->nullable();

            // Status field
            $table->enum('status', ['pending', 'confirmed', 'cancelled'])->default('pending');

            // Auditing / soft deletes
            $table->defaultAuditColumns();

            // Relationships
            $table->foreign('team_member')->references('id')->on('users')->onDelete('set null');
            $table->foreign('contact_id')->references('id')->on('contacts')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('calendar_appointments');
    }
};
