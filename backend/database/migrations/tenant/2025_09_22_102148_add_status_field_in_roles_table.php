<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
    {
        Schema::table('roles', function (Blueprint $table) {
            $table->enum('status', ['active', 'inactive'])->default('active')->after('slug');
            $table->boolean('is_protected')->default(false)->after('description')->comment('If true, role cannot be inactivated or deleted');
        });
    }

    public function down()
    {
        Schema::table('roles', function (Blueprint $table) {
            $table->dropColumn('status');
             $table->dropColumn('is_protected');
        });
    }
};
