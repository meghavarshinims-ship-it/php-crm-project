<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('email_campaign_recipients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('email_campaigns')->onDelete('cascade');
            $table->foreignId('contact_id')->constrained('contacts')->onDelete('cascade');
            $table->string('email');
            $table->enum('status', ['pending', 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'unsubscribed'])->default('pending');
            $table->string('message_id')->nullable(); // Twilio SendGrid message ID
            $table->dateTime('sent_at')->nullable();
            $table->dateTime('delivered_at')->nullable();
            $table->dateTime('opened_at')->nullable();
            $table->dateTime('clicked_at')->nullable();
            $table->dateTime('bounced_at')->nullable();
            $table->text('bounce_reason')->nullable();
            $table->string('message_id')->nullable()->index();
            $table->json('tracking_data')->nullable();
            $table->timestamps();

            $table->index(['campaign_id', 'status']);
            $table->index(['contact_id', 'campaign_id']);
        });
    }

    public function down()
    {
        Schema::dropIfExists('email_campaign_recipients');
    }
};
