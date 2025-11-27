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
            $table->string('favicon')->nullable()->after('logo');
        });

             Schema::table('resellers', function (Blueprint $table) {
            $table->string('favicon')->nullable()->after('reseller_logo');
         });
    }

    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn('favicon');
        });
         Schema::table('resellers', function (Blueprint $table) {
            $table->dropColumn('favicon');
        });
    }
};
