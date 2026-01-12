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
        Schema::create('custom_folder_fields', function (Blueprint $table) {
            $table->id();

            // FK to custom_folders.id
            $table->foreignId('custom_folder_id')
                ->constrained('custom_folders')
                ->cascadeOnUpdate()
                ->cascadeOnDelete()
                ->comment('References custom_folders.id');

            // Unique field key inside a folder
            $table->string('key')
                ->comment('Unique field identifier per folder');

            $table->string('label');

            $table->json('fields');

            $table->integer('sort_order')->default(0);

            $table->boolean('deletable')->default(false);

           $table->defaultAuditColumns();

            $table->unique(
                ['custom_folder_id', 'key'],
                'uq_custom_folder_fields_folder_id'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('custom_folder_fields');
    }
};
