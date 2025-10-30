<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
       

        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            // Drop old foreign keys
            $table->dropForeign(['sequence_id']);
            $table->dropForeign(['template_id']);

            // Rename columns
            $table->renameColumn('sequence_id', 'scheduled_id');
            $table->renameColumn('template_id', 'sequences_steps_id');
        });

        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            // Recreate foreign keys with new names and references
            $table->foreign('scheduled_id')
                ->references('id')
                ->on('email_sequences')
                ->onDelete('cascade')
                ->onUpdate('cascade');

            $table->foreign('sequences_steps_id')
                ->references('id')
                ->on('email_sequences_steps')
                ->onDelete('set null')
                ->onUpdate('cascade');
        });
    }

    public function down(): void
    {
        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            // Drop new foreign keys
            $table->dropForeign(['scheduled_id']);
            $table->dropForeign(['sequences_steps_id']);

            // Rename columns back
            $table->renameColumn('scheduled_id', 'sequence_id');
            $table->renameColumn('sequences_steps_id', 'template_id');
        });

        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            // Recreate original foreign keys
            $table->foreign('sequence_id')
                ->references('id')
                ->on('email_sequences')
                ->onDelete('cascade')
                ->onUpdate('cascade');

            $table->foreign('template_id')
                ->references('id')
                ->on('email_templates_sequences')
                ->onDelete('set null')
                ->onUpdate('cascade');
        });

        // Rename table back
        Schema::rename('email_scheduled_steps', 'email_scheduled_steps');
    }
};
