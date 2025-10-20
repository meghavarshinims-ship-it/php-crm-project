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
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();

            // Reference model (optional)
            $table->string('related_model')->nullable();       // e.g. 'Task'
            $table->unsignedBigInteger('related_model_id')->nullable(); // e.g. task ID

            // Core notification info
            $table->string('title');
            $table->text('description')->nullable();

            // Type of notification (e.g., email, in_app, sms, system)
            $table->enum('type', ['email', 'in_app', 'sms', 'system'])->default('in_app');

            // Tracking users
            $table->unsignedBigInteger('created_by_user_id')->nullable(); // who triggered
            $table->unsignedBigInteger('assigned_to_user_id')->nullable(); // who receives

            // Lifecycle status flags
            $table->boolean('is_read')->default(false);
            $table->boolean('is_email_sent')->default(false);
            $table->boolean('is_active')->default(true);

            $table->defaultAuditColumns();

            // Indexes
            $table->index(['assigned_to_user_id', 'is_read']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
