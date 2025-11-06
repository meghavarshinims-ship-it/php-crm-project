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
        Schema::create('phone_nos', function (Blueprint $table) {
            $table->id();
            $table->string('phone_no', 20)->unique(); // phone number
            $table->string('friendly_name', 100)->nullable(); // descriptive name
            $table->string('capabilities', 255)->nullable(); // capabilities (e.g., voice,sms)
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('phone_nos');
    }
};
