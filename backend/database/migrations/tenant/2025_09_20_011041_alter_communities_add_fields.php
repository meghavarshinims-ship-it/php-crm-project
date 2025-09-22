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
            if (!Schema::hasColumn('communities', 'code')) {
                $table->string('code')->nullable()->after('community_terms_description');
            }
    
            if (!Schema::hasColumn('communities', 'highlights')) {
                $table->string('highlights')->nullable()->after('code');
            }
    
            if (!Schema::hasColumn('communities', 'starting_price')) {
                $table->string('starting_price')->nullable()->after('highlights');
            }
    
            if (!Schema::hasColumn('communities', 'available_specs')) {
                $table->string('available_specs')->nullable()->after('starting_price');
            }
    
            if (!Schema::hasColumn('communities', 'page_url')) {
                $table->string('page_url')->nullable()->after('available_specs');
            }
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
                'available_specs',
                'page_url',
            ]);
        });
    }
};
