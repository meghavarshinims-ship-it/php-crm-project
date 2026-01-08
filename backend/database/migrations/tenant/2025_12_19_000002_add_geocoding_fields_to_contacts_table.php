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

            if (!Schema::hasColumn('contacts', 'latitude')) {
                $table->decimal('latitude', 10, 7)->nullable()->after('zip_code');
            }

            if (!Schema::hasColumn('contacts', 'longitude')) {
                $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            }

            if (!Schema::hasColumn('contacts', 'geo_status')) {
                $table->enum('geo_status', ['pending', 'success', 'failed'])
                    ->default('pending')
                    ->after('longitude');
            }
        });

        // Index must be checked separately
        Schema::table('contacts', function (Blueprint $table) {
            if (!Schema::hasColumn('contacts', 'geo_status')) {
                // index already handled above
            } else {
                $sm = Schema::getConnection()->getDoctrineSchemaManager();
                $indexes = $sm->listTableIndexes('contacts');

                if (!array_key_exists('contacts_geo_status_index', $indexes)) {
                    $table->index('geo_status');
                }
            }
        });

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contacts', function (Blueprint $table) {
            $table->dropIndex(['geo_status']);
            $table->dropColumn(['latitude', 'longitude', 'geo_status']);
        });
    }
};
