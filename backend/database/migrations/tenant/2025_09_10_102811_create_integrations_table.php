<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('integrations', function (Blueprint $table) {
            $table->id();
            $table->string('provider',50); // 'whatsapp', 'telegram', 'email', etc.
            $table->string('key',100);
            $table->longText('value');
            $table->timestamp('connected_at')->nullable();
            $table->timestamp('last_sync_at')->nullable();
            $table->timestamps();

            $table->index('provider');
            $table->index('key');


        });
    }

    public function down(): void
    {
        Schema::dropIfExists('integrations');
    }
};