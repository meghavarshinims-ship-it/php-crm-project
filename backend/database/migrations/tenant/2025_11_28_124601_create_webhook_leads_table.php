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
        Schema::create('webhook_leads', function (Blueprint $table) {
            $table->id();
            // $table->enum('source', [
            //     'facebook', 'google_ads', 'linkedin', 'twitter', 'instagram',
            //     'tiktok', 'pinterest', 'reddit', 'quora', 'bing_ads',
            //     'youtube', 'hubspot', 'salesforce', 'zapier', 'make',
            //     'zoho', 'activecampaign', 'mailchimp', 'sendinblue',
            //     'google_forms', 'typeform', 'jotform', 'calendly',
            //     'slack', 'discord', 'telegram', 'whatsapp_business',
            //     'crms', 'landing_pages', 'custom_api', 'other'
            // ]);
            $table->string('source');
            $table->json('lead_data');
            $table->json('metadata')->nullable();
            $table->boolean('processed')->default(false);
            $table->text('processing_notes')->nullable();
            $table->integer('processing_attempts')->default(0);
            $table->timestamp('processed_at')->nullable();
            $table->timestamp('next_retry_at')->nullable();
            $table->timestamps();
            
            $table->index(['source', 'processed']);
            $table->index(['processed', 'processing_attempts']);
            $table->index(['processed', 'created_at']);
            $table->index('next_retry_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('webhook_leads');
    }
};
