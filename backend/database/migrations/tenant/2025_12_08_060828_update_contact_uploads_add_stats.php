<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
        public function up()
        {
        Schema::table('contacts_uploads', function (Blueprint $table) {
        $table->integer('total_rows')->nullable();
        $table->integer('processed_rows')->default(0);
        $table->integer('success_count')->default(0);
        $table->integer('error_count')->default(0);
        $table->integer('warning_count')->default(0);
        $table->string('processing_status')->default('pending'); // pending, processing, completed, failed
        });


        Schema::create('contacts_upload_logs', function (Blueprint $table) {
        $table->id();
        $table->unsignedBigInteger('upload_id')->index();
        $table->integer('row_number');
        $table->string('status'); // success|error|warning
        $table->json('data')->nullable();
        $table->text('message')->nullable();
        $table->timestamps();

        $table->foreign('upload_id')->references('id')->on('contacts_uploads')->onDelete('cascade');
        });
        }


        public function down()
        {
        Schema::dropIfExists('contacts_upload_logs');
        Schema::table('contacts_uploads', function (Blueprint $table) {
        $table->dropColumn(['total_rows','processed_rows','success_count','error_count','warning_count','processing_status']);
        });
        }
};
