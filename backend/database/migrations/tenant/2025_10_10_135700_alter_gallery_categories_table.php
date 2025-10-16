<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('gallery_categories', function (Blueprint $table) {

            $table->text('type')->change();
            $table->boolean('is_default')->default(false);
        });
    }

    public function down()
    {
        Schema::table('gallery_categories', function (Blueprint $table) {
            $table->enum('type', ['model_home', 'community', 'home_design'])->nullable()->change();
            $table->dropColumn('is_default');
        });
    }
};