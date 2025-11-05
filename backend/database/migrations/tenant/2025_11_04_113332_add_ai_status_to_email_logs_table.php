<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // ✅ Skip if column already exists
        if (Schema::connection('tenant')->hasColumn('email_logs', 'ai_status')) {
            return;
        }

        Schema::connection('tenant')->table('email_logs', function (Blueprint $table) {
            $table->tinyInteger('ai_status')->default(0)->after('status')
                  ->comment('0=pending,1=processed,2=blocked,3=error');
        });
    }

    public function down(): void
    {
        if (Schema::connection('tenant')->hasColumn('email_logs', 'ai_status')) {
            Schema::connection('tenant')->table('email_logs', function (Blueprint $table) {
                $table->dropColumn('ai_status');
            });
        }
    }
};

