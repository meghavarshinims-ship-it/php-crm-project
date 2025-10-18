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
            if (!Schema::hasColumn('contacts', 'social_reference')) {
                $table->string('social_reference')->nullable();
            }

            if (!Schema::hasColumn('contacts', 'business_name')) {
                $table->string('business_name')->nullable();
            }

            if (!Schema::hasColumn('contacts', 'industry')) {
                $table->string('industry')->nullable();
            }

            if (!Schema::hasColumn('contacts', 'company_size')) {
                $table->string('company_size')->nullable();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contacts', function (Blueprint $table) {
            $columns = ['social_reference', 'business_name', 'industry', 'company_size'];

            foreach ($columns as $column) {
                if (Schema::hasColumn('contacts', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
