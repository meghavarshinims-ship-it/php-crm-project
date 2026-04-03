<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('report_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('report_name'); // added report name
            $table->string('report_type'); // e.g., opportunity
            $table->string('duration_type'); // daily, weekly, monthly, yearly
            $table->string('send_via'); // email, notification, both
            $table->json('recipients'); // JSON array of user/employee IDs
            $table->timestamp('last_sent_at')->nullable();
            $table->timestamp('next_run_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('report_schedules');
    }
};
