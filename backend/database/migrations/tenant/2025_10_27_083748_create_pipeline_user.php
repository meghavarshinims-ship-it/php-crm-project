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
        // ✅ Skip creation if table already exists
        if (!Schema::hasTable('pipeline_user')) {
            Schema::create('pipeline_user', function (Blueprint $table) {
                $table->id();

                $table->foreignId('pipeline_id')
                      ->constrained('pipelines')
                      ->onDelete('cascade');

                $table->foreignId('user_id')
                      ->constrained('users')
                      ->onDelete('cascade');

                $table->enum('permission', ['view', 'edit', 'owner'])
                      ->default('view');

                $table->foreignId('added_by')
                      ->nullable()
                      ->constrained('users')
                      ->nullOnDelete();

                $table->boolean('record_status')->default(true);

                $table->timestamps();

                $table->unique(['pipeline_id', 'user_id'], 'unique_pipeline_user');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // ✅ Drop only if table exists
        if (Schema::hasTable('pipeline_user')) {
            Schema::dropIfExists('pipeline_user');
        }
    }
};
