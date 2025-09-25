<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::connection('tenant')->create('home_design_community', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_id')->constrained('communities')->cascadeOnDelete();
            $table->foreignId('home_design_id')->constrained('home_designs')->cascadeOnDelete();
            $table->timestamps();
            $table->timestamp('deleted_at')->nullable();

            // Optional: prevent duplicate entries
            $table->unique(['community_id', 'home_design_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->dropIfExists('home_design_community');
    }
};
