<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('whatsapp_waba_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('waba_id')->unique();
            $table->string('business_id');
            $table->string('business_name');
            $table->string('waba_name');
            $table->enum('verification_status', ['verified', 'not_verified', 'pending'])->default('not_verified');
            $table->enum('ownership_type', ['owned', 'client'])->default('owned');
            $table->integer('phone_count')->default(0);
            $table->string('currency', 3)->default('USD');
            $table->string('timezone_id')->default('1');
            $table->boolean('is_selected')->default(false);
            $table->json('phone_numbers')->nullable();
            $table->json('facebook_data')->nullable();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('whatsapp_waba_accounts');
    }
};