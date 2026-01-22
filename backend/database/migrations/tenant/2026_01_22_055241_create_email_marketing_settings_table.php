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
        Schema::create('email_marketing_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('email_marketing_id')->constrained('email_marketing')->onDelete('cascade');
            
            // Sending Email Accounts
            $table->json('sending_email_accounts_tags')->nullable();
            
            // Credentials
            $table->string('esp_provider')->nullable()->comment('Email Service Provider type');
            $table->json('credentials')->nullable()->comment('Encrypted credentials for ESP');
            
            // Sending Preference
            $table->integer('lead_prioritization')->default(50)->comment('0 for new leads, 100 for follow-ups');
            $table->enum('variation_selection_mode', ['match_initial', 'round_robin'])->default('match_initial');
            $table->boolean('esp_matching')->default(false);
            
            // Opportunity Value
            $table->decimal('opportunity_value', 10, 2)->nullable();
            
            // Safety Settings
            $table->boolean('stop_on_reply')->default(true);
            $table->boolean('continue_on_ooo')->default(true);
            $table->boolean('stop_domain_on_reply')->default(false);
            $table->boolean('open_tracking')->default(true);
            $table->boolean('unsubscribe_link')->default(true);
            $table->boolean('send_as_plain_text')->default(false);
            $table->boolean('send_to_risky')->default(false);
            $table->boolean('auto_pause_bounce')->default(false);
            $table->decimal('bounce_pause_threshold', 5, 2)->nullable();
            $table->boolean('fallback_deleted')->default(false);
            $table->boolean('fallback_errored')->default(false);
            
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_marketing_settings');
    }
};
