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
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            $table->json('email_settings')->nullable()->after('from_email')->comment('JSON of sender profiles [{email, limit}]');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            $table->dropColumn('email_settings');
        });
    }
};
