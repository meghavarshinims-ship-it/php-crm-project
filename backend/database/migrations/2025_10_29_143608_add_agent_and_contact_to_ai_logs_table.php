<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_logs', function (Blueprint $table) {
            if (!Schema::hasColumn('ai_logs', 'agent_id')) {
                $table->integer('agent_id')->nullable()->after('user_id')->comment('Agent performing the request');
            }
            if (!Schema::hasColumn('ai_logs', 'contact_id')) {
                $table->integer('contact_id')->nullable()->after('agent_id')->comment('Contact related to the summary');
            }
        });
    }

    public function down(): void
    {
        Schema::table('ai_logs', function (Blueprint $table) {
            $table->dropColumn(['agent_id', 'contact_id']);
        });
    }
};
