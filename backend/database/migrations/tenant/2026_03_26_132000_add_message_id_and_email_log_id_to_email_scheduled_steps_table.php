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
        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            $table->string('message_id')->nullable()->after('email_sent');
            $table->unsignedBigInteger('email_log_id')->nullable()->after('message_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            $table->dropColumn(['message_id', 'email_log_id']);
        });
    }
};
