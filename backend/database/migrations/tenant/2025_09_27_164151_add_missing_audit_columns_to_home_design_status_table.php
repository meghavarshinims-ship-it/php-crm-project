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
        Schema::table('home_design_status', function (Blueprint $table) {
            // Add record_status if it doesn't exist
            if (!Schema::hasColumn('home_design_status', 'record_status')) {
                $table->string('record_status')->nullable()->after('deleted_at');
            }

            // Add IP address audit columns if they don't exist
            if (!Schema::hasColumn('home_design_status', 'created_ip')) {
                $table->string('created_ip')->nullable()->after('created_by');
            }

            if (!Schema::hasColumn('home_design_status', 'updated_ip')) {
                $table->string('updated_ip')->nullable()->after('updated_by');
            }

            if (!Schema::hasColumn('home_design_status', 'deleted_ip')) {
                $table->string('deleted_ip')->nullable()->after('deleted_by');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('home_design_status', function (Blueprint $table) {
            $table->dropColumn(['record_status', 'created_ip', 'updated_ip', 'deleted_ip']);
        });
    }
};
