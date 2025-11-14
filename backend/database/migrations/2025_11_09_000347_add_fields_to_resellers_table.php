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

            // $table->foreignId('country_id')->constrained()->onDelete('cascade');
            // $table->foreignId('state_id')->constrained()->onDelete('cascade');
            // $table->foreignId('city_id')->constrained()->onDelete('cascade');
            $table->unsignedBigInteger('country_id')->nullable();
            $table->unsignedBigInteger('state_id')->nullable();
            $table->unsignedBigInteger('city_id')->nullable();

            $table->string('zip');
        });
    }

    public function down(): void
    {
        Schema::table('resellers', function (Blueprint $table) {
            $table->dropForeign(['country_id']);
            $table->dropForeign(['state_id']);
            $table->dropForeign(['city_id']);

            $table->dropColumn([
                'business_name',
                'business_niche',
                'business_phone',
                'address',
                'country_id',
                'state_id',
                'city_id',
                'zip'
            ]);
        });
    }
};
