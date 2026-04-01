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
        Schema::table('notification_triggers', function (Blueprint $table) {
            if (!Schema::hasColumn('notification_triggers', 'last_sent_at')) {
                $table->timestamp('last_sent_at')->nullable();
            }
        });

        Schema::create('notification_trigger_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('trigger_id');
            $table->unsignedBigInteger('contact_id');
            $table->string('sent_type')->comment('Notification or Email');
            $table->timestamp('sent_at')->nullable();
            $table->string('status')->comment('success or failed');
            $table->text('response')->nullable();
            $table->timestamps();

            $table->index(['trigger_id', 'contact_id']);
            
            $table->foreign('trigger_id')->references('id')->on('notification_triggers')->onDelete('cascade');
            $table->foreign('contact_id')->references('id')->on('contacts')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notification_trigger_logs');

        Schema::table('notification_triggers', function (Blueprint $table) {
             if (Schema::hasColumn('notification_triggers', 'last_sent_at')) {
                 $table->dropColumn('last_sent_at');
             }
        });
    }
};
