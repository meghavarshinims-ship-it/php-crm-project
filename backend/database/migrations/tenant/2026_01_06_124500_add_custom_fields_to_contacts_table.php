<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('contacts') && !Schema::hasColumn('contacts', 'custom_fields')) {
            Schema::table('contacts', function (Blueprint $table) {
                $table->json('custom_fields')->nullable()->after('special_instruction');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('contacts') && Schema::hasColumn('contacts', 'custom_fields')) {
            Schema::table('contacts', function (Blueprint $table) {
                $table->dropColumn('custom_fields');
            });
        }
    }
};
