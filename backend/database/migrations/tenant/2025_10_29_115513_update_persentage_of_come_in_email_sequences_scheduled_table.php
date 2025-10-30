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
        Schema::table('email_sequences_scheduled', function (Blueprint $table) {
            // If column already exists and needs modification
            if (Schema::hasColumn('email_sequences_scheduled', 'persentage_of_come')) {
                $table->decimal('persentage_of_come', 5, 2)
                      ->default(0)
                      ->comment('Percentage of completion')
                      ->change();
            } else {
                // If column does not exist, create it
                $table->decimal('persentage_of_come', 5, 2)
                      ->default(0)
                      ->after('status')
                      ->comment('Percentage of completion');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('email_sequences_scheduled', function (Blueprint $table) {
            $table->dropColumn('persentage_of_come');
        });
    }
};
