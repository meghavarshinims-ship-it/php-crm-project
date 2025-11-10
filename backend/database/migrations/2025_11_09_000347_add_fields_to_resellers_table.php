<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('resellers', function (Blueprint $table) {
            $table->string('business_name');
             $table->string('business_niche')->nullable();
            $table->string('business_phone');
            $table->text('address');
            $table->string('city');
            $table->string('state');
            $table->string('country');
            $table->string('zip');
        });
    }

    public function down(): void
    {
        Schema::table('resellers', function (Blueprint $table) {
        $table->dropColumn([
                        'business_name',
                        'business_niche',
                        'business_phone',
                        'address',
                        'city',
                        'state',
                        'country',
                        'zip'
                    ]);     
                });
    }
};

