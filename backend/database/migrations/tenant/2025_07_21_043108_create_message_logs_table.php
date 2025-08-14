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
            $table->string('type')->nullable();
            $table->string('to');
            $table->text('message');
            $table->boolean('status');
            $table->text('response')->nullable();
            $table->string('direction')->default('outgoing'); // outgoing | incoming
            $table->boolean('is_read')->default(false); // unread by default
            
            $table->defaultAuditColumns();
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
