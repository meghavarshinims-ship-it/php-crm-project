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
        Schema::create('calls', function (Blueprint $table) {
            $table->id();
            
            // Contact relationship
            $table->unsignedBigInteger('contact_id');
            $table->foreign('contact_id')->references('id')->on('contacts')->onDelete('cascade');
            
            // Twilio call details
            $table->string('twilio_call_sid')->unique()->nullable();
            $table->string('from_number', 20);
            $table->string('to_number', 20);
            $table->string('direction')->nullable();
            $table->string('status')->nullable();
            
            // Call details
            $table->integer('duration')->nullable()->comment('Duration in seconds');
            $table->decimal('price', 10, 6)->nullable()->comment('Call cost');
            $table->string('price_unit', 10)->nullable()->default('USD');
            $table->string('call_type')->nullable();
            $table->string('answered_by')->nullable()->comment('Who answered the call');
            
            // Timing
            $table->timestamp('call_start_time')->nullable();
            $table->timestamp('call_end_time')->nullable();
            
            // Recording details
            $table->string('recording_url')->nullable();
            $table->string('recording_sid')->nullable();
            $table->integer('recording_duration')->nullable()->comment('Recording duration in seconds');
            $table->string('recording_status')->nullable();
            $table->boolean('is_recorded')->default(false);
            
            // Additional information
            $table->text('notes')->nullable();
            $table->json('tags')->nullable();
            $table->json('twilio_response')->nullable()->comment('Full Twilio response data');
            
            $table->defaultAuditColumns();
            
            // Indexes for performance
            $table->index(['contact_id']);
            $table->index(['twilio_call_sid']);
            $table->index(['direction']);
            $table->index(['status']);
            $table->index(['call_type']);
            $table->index(['is_recorded']);
            $table->index(['created_at']);
            $table->index(['from_number']);
            $table->index(['to_number']);
            $table->index(['created_by']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('calls');
    }
};
