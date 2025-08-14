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
            $table->string('from_number');
            $table->string('to_number');
            $table->string('sid')->nullable()->index(); // Twilio call SID with index
            $table->integer('duration')->default(0); // in seconds
            $table->string('status')->nullable()->index(); // completed, failed, etc. with index
            $table->timestamp('call_at')->nullable();
            $table->string('recording_sid')->nullable()->index();
            $table->text('recording_url')->nullable(); // Changed to text for long URLs
            $table->integer('recording_duration')->default(0);
            $table->foreignId('contact_id')->nullable()->constrained()->onDelete('cascade');
            $table->defaultAuditColumns();
            
            // Composite indexes for common queries
            // $table->index(['contact_id', 'call_at']);
            // $table->index(['status', 'call_at']);
            // $table->index(['sid', 'status']); // For webhook lookups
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
