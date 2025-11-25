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
            $table->string('purchased_region', 100)
                  ->nullable()
                  ->after('phone_no'); // add after phone_no or any column you want
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('phone_nos', function (Blueprint $table) {
            $table->dropColumn('purchased_region');
        });
    }
};
