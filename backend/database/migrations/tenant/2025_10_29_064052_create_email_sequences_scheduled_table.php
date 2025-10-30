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
        Schema::create('email_sequences_scheduled', function (Blueprint $table) {
            $table->id();
            $table->string('trigger_for');
            $table->string('module_type');
            $table->unsignedBigInteger('module_id');
            $table->unsignedBigInteger('sequences_id'); 
            $table->foreign('sequences_id')
                ->references('id')
                ->on('email_sequences')
                ->onDelete('cascade')
                ->onUpdate('cascade');           
            $table->string('status');
            $table->string('persentage_of_come');
            $table->defaultAuditColumns();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_sequences_scheduled');
    }
};
