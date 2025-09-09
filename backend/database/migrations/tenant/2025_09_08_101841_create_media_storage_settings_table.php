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
        Schema::create('media_storage_settings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string("provider")->nullable();
            $table->string("status")->nullable();
            $table->string("default_visibility")->nullable();
            $table->string('root_folder_id')->nullable();
            $table->string('root_path')->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('connected_at')->nullable();
            $table->timestamp('disconnected_at')->nullable();
            $table->defaultAuditColumns();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media_storage_settings');
    }
};
