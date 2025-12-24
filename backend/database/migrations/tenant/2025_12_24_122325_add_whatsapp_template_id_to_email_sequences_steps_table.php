<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {

            // 🔹 WhatsApp Template FK
            $table->unsignedBigInteger('whatsapp_template_id')
                ->nullable()
                ->after('template_id')
                ->comment('FK: whatsapp_templates.id');

            // $table->foreign('whatsapp_template_id')
            //     ->references('id')
            //     ->on('whatsapp_templates')
            //     ->onDelete('set null')
            //     ->onUpdate('cascade');
        });
    }

    public function down(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            // $table->dropForeign(['whatsapp_template_id']);
            $table->dropColumn('whatsapp_template_id');
        });
    }
};
