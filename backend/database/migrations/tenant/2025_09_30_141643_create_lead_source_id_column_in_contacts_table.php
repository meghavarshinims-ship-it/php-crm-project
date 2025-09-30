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
       Schema::table('contacts', function (Blueprint $table) {
            $table->unsignedBigInteger('source_id')->nullable()->after('source');
            $table->foreign('source_id')->references('id')->on('lead_sources')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lead_source_id_column_in_contacts');
    }
};
