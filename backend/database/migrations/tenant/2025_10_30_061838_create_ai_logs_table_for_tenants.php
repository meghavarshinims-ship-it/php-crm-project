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
        // 1️⃣ Create table if it doesn't exist
        if (!Schema::hasTable('ai_logs')) {
            Schema::create('ai_logs', function (Blueprint $table) {
                $table->id();
                $table->string('action', 255);
                $table->longText('request_text');
                $table->longText('response_text')->nullable();
                $table->tinyInteger('status')->default(0)->comment('0 = pending, 1 = completed, 2 = failed');
                $table->string('model', 225)->nullable();
                $table->integer('total_token_use')->default(0);
                $table->unsignedBigInteger('user_id')->nullable();
                $table->foreign('user_id')->references('id')->on('users')->onDelete('set null');
                $table->timestamps();
            });
        }

        // 2️⃣ Add columns if the table already exists but is missing them
        Schema::table('ai_logs', function (Blueprint $table) {
            if (!Schema::hasColumn('ai_logs', 'agent_id')) {
                $table->integer('agent_id')->nullable()->after('user_id')->comment('Agent performing the request');
            }
            if (!Schema::hasColumn('ai_logs', 'contact_id')) {
                $table->integer('contact_id')->nullable()->after('agent_id')->comment('Contact related to the request');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Safely drop columns and table
        if (Schema::hasTable('ai_logs')) {
            Schema::table('ai_logs', function (Blueprint $table) {
                if (Schema::hasColumn('ai_logs', 'agent_id')) {
                    $table->dropColumn('agent_id');
                }
                if (Schema::hasColumn('ai_logs', 'contact_id')) {
                    $table->dropColumn('contact_id');
                }
            });

            Schema::dropIfExists('ai_logs');
        }
    }
};