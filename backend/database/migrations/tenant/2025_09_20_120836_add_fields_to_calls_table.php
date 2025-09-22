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
        Schema::table('calls', function (Blueprint $table) {
            $table->string('transcription_sid')->nullable()->after('recording_status');
            $table->string('transcription_url')->nullable()->after('transcription_sid');
            $table->string('transcription_status')->nullable()->after('transcription_url');
            $table->longText('transcription_text')->nullable()->after('transcription_status'); // Optional
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calls', function (Blueprint $table) {
            $table->dropColumn([
                'transcription_sid',
                'transcription_url',
                'transcription_status',
                'transcription_text'
            ]);
        });
    }
};
