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
        Schema::connection('tenant')->table('whatsapp_templates', function (Blueprint $table) {
            $table->json('media_urls')->nullable()->after('components');
        });
    }

    public function down()
    {
        Schema::connection('tenant')->table('whatsapp_templates', function (Blueprint $table) {
            $table->dropColumn('media_urls');
        });
    }
};
