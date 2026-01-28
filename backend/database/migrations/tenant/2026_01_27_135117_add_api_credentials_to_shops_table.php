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
        Schema::table('shops', function (Blueprint $table) {
            $table->string('api_key')->nullable()->after('shop_domain');
            $table->string('api_secret')->nullable()->after('api_key');
            $table->text('scopes')->nullable()->after('api_secret');
            $table->string('api_version')->default('2024-01')->after('scopes');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('shops', function (Blueprint $table) {
            $table->dropColumn(['api_key', 'api_secret', 'scopes', 'api_version']);
        });
    }
};
