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
        Schema::create('email_scheduled_steps', function (Blueprint $table) {
            $table->id();

            // Relationship: step belongs to one email sequence
            $table->unsignedBigInteger('sequence_id')->comment('FK: email_sequences.id');
            $table->foreign('sequence_id')
                ->references('id')
                ->on('email_sequences')
                ->onDelete('cascade')
                ->onUpdate('cascade');

            $table->unsignedBigInteger('template_id')->nullable()->comment('FK: email_templates_sequences.id');
            $table->foreign('template_id')
                ->references('id')
                ->on('email_templates_sequences')
                ->onDelete('set null')
                ->onUpdate('cascade');

            $table->integer('step_order')->default(1)->comment('Order of execution within the sequence');
            $table->date('execution_date')->nullable()->comment('Scheduled date for this step');
            $table->time('execution_time')->nullable()->comment('Time of day to execute the step');
            $table->defaultAuditColumns();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_scheduled_steps');
    }
};
