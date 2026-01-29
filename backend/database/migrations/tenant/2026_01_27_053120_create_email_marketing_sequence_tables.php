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
        // 1. Marketing Sequences (Steps)
        Schema::create('email_marketing_sequences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('email_marketing_id')->constrained('email_marketing')->onDelete('cascade');
            $table->integer('step_number')->index();
            $table->integer('wait_duration')->default(0);
            $table->string('wait_unit')->default('days')->comment('days, hours, minutes');
            $table->string('status')->default('active')->index();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->tinyInteger('record_status')->default(1)->index();
            $table->timestamps();
        });

        // 2. Sequence Variation Codes (A, B, C variants for each step)
        Schema::create('email_marketing_sequences_code', function (Blueprint $table) {
            $table->id();
            $table->foreignId('email_marketing_sequence_id')->constrained('email_marketing_sequences')->onDelete('cascade');
            // $table->foreignId('email_campaign_id')->nullable()->constrained('email_campaigns')->onDelete('set null');
            $table->foreignId('template_id')->nullable()->constrained('email_templates')->onDelete('set null');
            $table->string('subject')->nullable();
            $table->string('variation_name')->nullable()->comment('e.g., Discount Offer');
            $table->string('variation_code')->length(10)->comment('A, B, C, etc.');
            $table->string('status')->default('active')->index();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->tinyInteger('record_status')->default(1)->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_marketing_sequences_code');
        Schema::dropIfExists('email_marketing_sequences');
    }
};
