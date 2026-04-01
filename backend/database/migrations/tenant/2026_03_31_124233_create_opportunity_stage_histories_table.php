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
        Schema::create('opportunity_stage_histories', function (Blueprint $table) {
            $table->id();

            // Relations
            $table->unsignedBigInteger('opportunity_id')->index();
            $table->unsignedBigInteger('pipline_id')->index(); // the CRM uses pipline_id explicitly
            $table->unsignedBigInteger('opportunity_stage_id')->index();

            // Time tracking
            $table->timestamp('entered_at');
            $table->timestamp('exited_at')->nullable();
            $table->integer('duration_days')->nullable();

            $table->timestamps();

            // Foreign Keys
            $table->foreign('opportunity_id')->references('id')->on('opportunities')->onDelete('cascade');
            $table->foreign('pipline_id')->references('id')->on('piplines')->onDelete('cascade');
            $table->foreign('opportunity_stage_id')->references('id')->on('opportunity_stages')->onDelete('cascade');
            
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('opportunity_stage_histories');
    }
};
