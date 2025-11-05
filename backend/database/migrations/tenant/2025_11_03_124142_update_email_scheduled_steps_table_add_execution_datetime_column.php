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
        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            $table->dropColumn(['execution_date', 'execution_time']);
            $table->dateTime('execution_datetime')->nullable()->comment('Execution time in UTC');
        });
    }

    public function down()
    {
        Schema::table('email_scheduled_steps', function (Blueprint $table) {
            $table->date('execution_date')->nullable();
            $table->time('execution_time')->nullable();
            $table->dropColumn('execution_datetime');
        });
    }
};
