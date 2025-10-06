<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('communities', function (Blueprint $table) {
            if (!Schema::hasColumn('communities', 'nearby_landmarks')) {
                $table->text('nearby_landmarks')->nullable()->after('description');
            }

            if (!Schema::hasColumn('communities', 'hoa_fees')) {
                $table->decimal('hoa_fees', 10, 2)->nullable()->after('nearby_landmarks');
            }

            if (!Schema::hasColumn('communities', 'available_lots')) {
                $table->integer('available_lots')->nullable()->after('hoa_fees');
            }

            if (!Schema::hasColumn('communities', 'parks')) {
                $table->text('parks')->nullable()->after('available_lots');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('communities', function (Blueprint $table) {
            $table->dropColumn(['nearby_landmarks', 'hoa_fees', 'available_lots', 'parks']);
        });
    }
};
