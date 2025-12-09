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
            $table->string('stripe_account_id')->nullable()->after('settings');
            $table->text('stripe_access_token')->nullable();
            $table->text('stripe_refresh_token')->nullable();
            $table->string('stripe_publishable_key')->nullable();
            $table->boolean('stripe_connected')->default(false);
            $table->timestamp('stripe_connected_at')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn([
                'stripe_account_id',
                'stripe_access_token',
                'stripe_refresh_token',
                'stripe_publishable_key',
                'stripe_connected',
                'stripe_connected_at',
            ]);
        });
    }
};

