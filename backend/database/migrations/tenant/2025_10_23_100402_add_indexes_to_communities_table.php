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
        Schema::table('communities', function (Blueprint $table) {

            $table->index('deleted_at', 'idx_communities_deleted_at');
            $table->index('record_status', 'idx_communities_record_status');

            $table->index('country_id', 'idx_communities_country_id');
            $table->index('state_id', 'idx_communities_state_id');
            $table->index('city_id', 'idx_communities_city_id');
            $table->index('region_id', 'idx_communities_region_id');

            $table->index('name', 'idx_communities_name');
            $table->index('code', 'idx_communities_code');
            $table->index('status_id', 'idx_communities_status_id');

            $table->index(['deleted_at', 'record_status'], 'idx_communities_deleted_status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('communities', function (Blueprint $table) {
            $table->dropIndex('idx_communities_deleted_at');
            $table->dropIndex('idx_communities_record_status');
            $table->dropIndex('idx_communities_country_id');
            $table->dropIndex('idx_communities_state_id');
            $table->dropIndex('idx_communities_city_id');
            $table->dropIndex('idx_communities_name');
            $table->dropIndex('idx_communities_code');
            $table->dropIndex('idx_communities_deleted_status');
        });
    }
};
