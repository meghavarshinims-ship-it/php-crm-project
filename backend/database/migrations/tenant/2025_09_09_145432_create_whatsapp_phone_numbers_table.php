<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_phone_numbers', function (Blueprint $table) {
            $table->id();
            $table->string('phone_number_id')->nullable()->unique(); 
            $table->string('display_phone_number')->unique(); 
            $table->string('verified_name')->nullable(); 
            $table->enum('quality_rating', ['GREEN', 'YELLOW', 'RED', 'UNKNOWN'])->default('UNKNOWN');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_business_verified')->default(false);
            $table->json('facebook_data')->nullable();
            $table->timestamp('last_verified_at')->nullable();
            $table->timestamps();
            
            $table->index(['is_active']);
            $table->index(['is_business_verified']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_phone_numbers');
    }
};