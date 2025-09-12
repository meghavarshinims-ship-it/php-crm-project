<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('whatsapp_phone_numbers', function (Blueprint $table) {
            $table->string('country_code', 5)->nullable()->after('display_phone_number');
            $table->string('country_name')->nullable()->after('country_code');
            $table->string('business_name')->nullable()->after('verified_name');
            $table->integer('messaging_limit_per_24h')->default(1000)->after('quality_rating');
            $table->string('throughput_level')->default('STANDARD')->after('messaging_limit_per_24h');
            $table->string('platform_type')->default('CLOUD_API')->after('throughput_level');
            $table->string('code_verification_status')->default('NOT_VERIFIED')->after('platform_type');
            
            // Add indexes for better performance
            $table->index(['country_code']);
            $table->index(['quality_rating']);
        });
    }

    public function down(): void
    {
        Schema::table('whatsapp_phone_numbers', function (Blueprint $table) {
            $table->dropIndex(['country_code']);
            $table->dropIndex(['quality_rating']);
            
            $table->dropColumn([
                'country_code',
                'country_name', 
                'business_name',
                'messaging_limit_per_24h',
                'throughput_level',
                'platform_type',
                'code_verification_status'
            ]);
        });
    }
};