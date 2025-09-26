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
        Schema::table('integrations', function (Blueprint $table) {
            $table->unsignedBigInteger('master_id')->nullable()->after('value');
            
            // Add index for better performance when querying by master_id
            $table->index(['provider', 'master_id']);
            $table->index(['provider', 'key', 'master_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('integrations', function (Blueprint $table) {
            $table->dropIndex(['provider', 'master_id']);
            $table->dropIndex(['provider', 'key', 'master_id']);
            $table->dropColumn('master_id');
        });
    }
};
