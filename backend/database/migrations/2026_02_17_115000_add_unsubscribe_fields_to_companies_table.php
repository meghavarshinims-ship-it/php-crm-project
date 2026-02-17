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
        Schema::table('companies', function (Blueprint $table) {
            $table->uuid('unsubscribe_token')->unique()->nullable()->after('password');
            $table->timestamp('email_unsubscribed_at')->nullable()->after('unsubscribe_token');
            $table->json('email_preferences')->nullable()->after('email_unsubscribed_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn(['unsubscribe_token', 'email_unsubscribed_at', 'email_preferences']);
        });
    }
};
