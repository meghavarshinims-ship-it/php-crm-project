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
        Schema::create('email_template_folders', function (Blueprint $table) {
            $table->id();
            $table->string("name")->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
        });

        Schema::table('email_templates', function (Blueprint $table) {
            $table->foreignId('email_template_folder_id')
                ->nullable()
                ->constrained('email_template_folders')
                ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_template_folders');

        Schema::table('email_templates', function (Blueprint $table) {
            $table->dropColumn([
                'email_template_folder_id',
            ]);
        });
    }
};
