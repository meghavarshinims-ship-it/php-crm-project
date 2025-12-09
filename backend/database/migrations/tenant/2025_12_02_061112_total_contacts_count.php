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
        Schema::create('contact_totals', function (Blueprint $table) {
            $table->id();                 // Auto-increment ID
            $table->bigInteger('total');  // Total count
            $table->timestamps();         // Created_at + Updated_at (optional)
        });

         DB::table('contact_totals')->insert([
            'total' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('contact_totals');
    }
};
