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
        Schema::table('notification_triggers', function (Blueprint $table) {
            $table->string('notification_title')->nullable()->after('column_name');
            $table->text('notification_description')->nullable()->after('notification_title');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('notification_triggers', function (Blueprint $table) {
            $table->dropColumn(['title', 'description']);
        });
    }
};
