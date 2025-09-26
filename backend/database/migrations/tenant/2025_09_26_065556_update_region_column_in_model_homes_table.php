<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            $table->renameColumn('region', 'region_id');
            $table->unsignedBigInteger('region_id')->change();
        });
    }

    public function down(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            // Revert type back
            $table->string('region_id')->change();

            // Rename back
            $table->renameColumn('region_id', 'region');
        });
    }
};
