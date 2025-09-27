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
        Schema::table('model_homes', function (Blueprint $table) {
            // Change visiting_hours from JSON to TEXT
            $table->text('visiting_hours')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            // Revert visiting_hours back to JSON
            $table->json('visiting_hours')->nullable()->change();
        });
    }
};
