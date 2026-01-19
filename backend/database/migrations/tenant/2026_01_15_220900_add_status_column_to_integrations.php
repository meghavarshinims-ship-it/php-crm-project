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
        // Check if 'status' column exists before adding it
        if (!Schema::hasColumn('integrations', 'status')) {
            Schema::table('integrations', function (Blueprint $table) {
                $table->string('status', 50)->nullable()->after('connected_account');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('integrations', 'status')) {
            Schema::table('integrations', function (Blueprint $table) {
                $table->dropColumn('status');
            });
        }
    }
};
