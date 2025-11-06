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
         Schema::table('phone_nos', function (Blueprint $table) {
            // // Drop old 'capabilities' column if it exists
            // if (Schema::hasColumn('phone_nos', 'capabilities')) {
            //     $table->dropColumn('capabilities');
            // }

            // Add new boolean columns
            $table->boolean('sms')->default(false)->after('friendly_name');
            $table->boolean('mms')->default(false)->after('sms');
            $table->boolean('voice')->default(false)->after('mms');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
