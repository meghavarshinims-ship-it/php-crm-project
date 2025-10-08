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
         Schema::table('communities', function (Blueprint $table) {
            $table->unsignedBigInteger('sales_agent_id')->nullable()->after('status_c');
        });

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('communities', function (Blueprint $table) {
      
            $table->dropColumn('sales_agent_id');
        });
    }
};
