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
        if (!Schema::hasTable('pipeline_user')) {
            Schema::create('pipeline_user', function (Blueprint $table) {
                $table->id();

                // Just store the IDs (no foreign key enforcement)
                $table->unsignedBigInteger('pipeline_id');
                $table->unsignedBigInteger('user_id');
                $table->unsignedBigInteger('added_by')->nullable();

                $table->enum('permission', ['view', 'edit', 'owner'])
                      ->default('view');

                //$table->boolean('record_status')->default(true);

                $table->timestamps();

                // Unique constraint for combination
                $table->unique(['pipeline_id', 'user_id'], 'unique_pipeline_user');

                // Optional: add indexes for performance
                $table->index('pipeline_id');
                $table->index('user_id');
                $table->index('added_by');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pipeline_user');
    }
};
