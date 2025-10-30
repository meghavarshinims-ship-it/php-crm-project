<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('email_scheduled_steps', function (Blueprint $table) {

            // Drop old constraints if exist
            $table->dropForeign(['scheduled_id']);
            $table->dropForeign(['sequences_steps_id']);

            // Recreate proper foreign keys
            $table->foreign('scheduled_id')
                ->references('id')
                ->on('email_sequences_scheduled')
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
            $table->dropForeign(['scheduled_id']);
            $table->dropForeign(['sequences_steps_id']);
        });
    }
};
