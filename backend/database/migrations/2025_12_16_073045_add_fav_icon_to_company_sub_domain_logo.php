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
        Schema::table('company_sub_domain_logo', function (Blueprint $table) {
            $table->string('fav_icon')->nullable()->after('logo');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('company_sub_domain_logo', function (Blueprint $table) {
              $table->dropColumn('fav_icon');
        });
    }
};
