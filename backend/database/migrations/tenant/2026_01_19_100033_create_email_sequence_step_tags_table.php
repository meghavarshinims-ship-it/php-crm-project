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
        Schema::create('email_sequence_step_tags', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('email_sequences_step_id');
            $table->unsignedBigInteger('tag_id');
            // $table->timestamps();

            $table->foreign('email_sequences_step_id', 'seq_step_fk')->references('id')->on('email_sequences_steps')->onDelete('cascade');
            $table->foreign('tag_id', 'tag_fk')->references('id')->on('tags')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_sequence_step_tags');
    }
};
