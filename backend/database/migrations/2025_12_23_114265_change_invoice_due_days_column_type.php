<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasColumn('invoices', 'due_days')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->dropColumn('due_days');
            });
        }
        
        Schema::table('invoices', function (Blueprint $table) {
            $table->integer('due_days')->default(1);
        });
    }

    public function down(): void
    {
        // Drop the integer column
        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn('due_days');
        });
        
        // Re-add as tinyInteger
        Schema::table('invoices', function (Blueprint $table) {
            $table->tinyInteger('due_days')->default(1);
        });
    }
};