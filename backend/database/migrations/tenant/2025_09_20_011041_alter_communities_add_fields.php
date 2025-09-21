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
            /*  $table->string('code')->nullable()->after('community_terms_description');
             $table->string('highlights')->nullable()->after('code'); */
            $table->string('starting_price')->nullable()/* ->after('floor_plan') */ ;
            $table->text('guarantee')->nullable()->after('starting_price');
            $table->text('eco_features')->nullable()->after('guarantee');
            $table->string('page_url')->nullable()->after('eco_features');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('communities', function (Blueprint $table) {
            $table->dropColumn([
                'code',
                'highlights',
                'starting_price',
                'guarantee',
                'eco_features',
                'page_url',
            ]);
        });
    }
};
