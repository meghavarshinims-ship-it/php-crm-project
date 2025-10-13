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
            $table->string('ninja_support_name')->nullable();
            $table->string('ninja_support_email')->nullable();
            $table->string('ninja_support_company_id')->nullable();
            $table->string('ninja_support_apikey')->nullable();

            $table->string('gotincite_email')->nullable();
            $table->string('gotincite_username')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn([
                "ninja_support_name",
                "ninja_support_email",
                "ninja_support_company_id",
                "ninja_support_apikey",
                "gotincite_email",
                "gotincite_username",
            ]);
        });
    }
};
