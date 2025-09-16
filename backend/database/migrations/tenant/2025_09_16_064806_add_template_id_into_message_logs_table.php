<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::connection('tenant')->table('message_logs', function (Blueprint $table) {
            $table->unsignedBigInteger('template_id')->nullable()->after('message');
            $table->json('template_parameters')->nullable()->after('template_id');
        });
    }

    public function down()
    {
        Schema::connection('tenant')->table('message_logs', function (Blueprint $table) {
            $table->dropColumn(['template_id', 'template_parameters']);
        });
    }
};
