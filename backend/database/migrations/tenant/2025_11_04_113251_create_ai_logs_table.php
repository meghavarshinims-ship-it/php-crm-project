<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // ✅ Skip if table already exists
        if (Schema::connection('tenant')->hasTable('ai_logs')) {
            return;
        }

        Schema::connection('tenant')->create('ai_logs', function (Blueprint $table) {
            $table->id();
            $table->string('action')->index();
            $table->longText('request_text')->nullable();
            $table->longText('response_text')->nullable();
            $table->tinyInteger('status')->default(0)->comment('0=pending,1=success,2=error');
            $table->string('model', 50)->nullable();
            $table->unsignedBigInteger('user_id')->default(0);
            $table->unsignedBigInteger('agent_id')->default(0);
            $table->unsignedBigInteger('contact_id')->default(0);
            $table->integer('total_token_use')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::connection('tenant')->dropIfExists('ai_logs');
    }
};
