<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('email_sequences', function (Blueprint $table) {
            $table->string('trigger_event', 100)
                ->nullable()
                ->after('name')
                ->comment('Defines what triggers this email sequence, e.g., Lead Created, Form Submitted, etc.');
        });
    }

    public function down(): void
    {
        Schema::table('email_sequences', function (Blueprint $table) {
            $table->dropColumn('trigger_event');
        });
    }
};
