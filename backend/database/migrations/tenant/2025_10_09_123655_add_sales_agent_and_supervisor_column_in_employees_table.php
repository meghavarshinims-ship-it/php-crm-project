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
         Schema::table('employees', function (Blueprint $table) {
            $table->tinyInteger('is_sales_agent')->default(0)->comment('0 = No, 1 = Yes')->after('is_active');
            $table->tinyInteger('is_supervisor')->default(0)->comment('0 = No, 1 = Yes')->after('is_sales_agent');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            //
        });
    }
};
