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
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            // Drop old foreign key
            $table->dropForeign(['template_id']);

            // Add new foreign key referencing email_templates
            $table->foreign('template_id')
                ->references('id')
                ->on('email_templates')
                ->onDelete('set null')
                ->onUpdate('cascade');
        });
    }

    public function down(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            // Rollback to old reference if needed
            $table->dropForeign(['template_id']);

            $table->foreign('template_id')
                ->references('id')
                ->on('email_templates_sequences')
                ->onDelete('set null')
                ->onUpdate('cascade');
        });
    }
};
