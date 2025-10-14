<?php

use App\Models\MessageLog;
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
        Schema::create('message_logs', function (Blueprint $table) {
            $table->id();
            $table->morphs('loggable'); // polymorphic relation
            $table->string('type', 50)->nullable(); // Limit type to 50 chars
            $table->string('to');
            $table->text('message');
            $table->boolean('status');
            $table->text('response')->nullable();
            $table->string('direction', 20)->default('outgoing'); // Limit direction to 20 chars
            $table->boolean('is_read')->default(false); // unread by default

            $table->defaultAuditColumns();

            // Add individual indexes instead of composite
            // $table->index('direction');
            // $table->index('type');
            // $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('message_logs');
    }
};