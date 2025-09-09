<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('whatsapp_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // Template name
            $table->string('language')->default('en_US'); // Language code
            $table->enum('category', ['MARKETING', 'UTILITY', 'AUTHENTICATION'])->default('MARKETING');
            $table->json('components'); // Header, body, footer, buttons
            $table->enum('status', ['PENDING', 'APPROVED', 'REJECTED', 'DISABLED'])->default('PENDING');
            $table->string('template_id')->nullable(); // WhatsApp template ID after approval
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('whatsapp_templates');
    }
};