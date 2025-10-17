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
            $table->string('password')->nullable()->change();
            $table->string('job_title')->nullable()->change();
            $table->string('password_setup_token')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->string('password')->nullable(false)->change();
            $table->string('job_title')->nullable(false)->change();
            $table->dropColumn('password_setup_token');
        });
    }
};
