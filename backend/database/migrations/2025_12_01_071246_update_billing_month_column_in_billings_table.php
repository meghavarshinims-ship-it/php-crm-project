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
    Schema::table('billings', function (Blueprint $table) {
        if (Schema::hasColumn('billings', 'billing_month')) {
            $table->dropColumn('billing_month');
        }

        $table->tinyInteger('billing_month')->nullable();
    });
}

public function down(): void
{
    Schema::table('billings', function (Blueprint $table) {
        if (Schema::hasColumn('billings', 'billing_month')) {
            $table->dropColumn('billing_month');
        }
    });
}

};
