<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('whatsapp_templates', function (Blueprint $table) {
            $table->string('business_account_id')->nullable()->after('id');
            $table->index('business_account_id');
        });
    }

    public function down()
    {
        Schema::table('whatsapp_templates', function (Blueprint $table) {
            $table->dropIndex(['business_account_id']);
            $table->dropColumn('business_account_id');
        });
    }
};