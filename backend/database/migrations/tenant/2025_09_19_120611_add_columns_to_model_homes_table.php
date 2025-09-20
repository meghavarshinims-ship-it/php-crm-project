<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {           
            $table->string('floor_plan')->nullable()->after('name'); // Associated Floor Plan
            $table->string('community')->nullable()->after('floor_plan'); // Community
            $table->enum('status', ['open', 'under_construction', 'closed', 'coming_soon'])
                  ->nullable()->after('community'); // Status

            $table->string('home_address')->nullable()->after('status'); // Model Home Address
            $table->string('region')->nullable()->after('home_address'); // City / State / ZIP (generalized)
            $table->decimal('latitude', 10, 7)->nullable()->after('region'); // Latitude
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude'); // Longitude

            $table->integer('area_sqft')->nullable()->after('longitude'); // Square Footage
            $table->tinyInteger('bedrooms')->nullable()->after('area_sqft'); // Bedrooms
            $table->tinyInteger('bathrooms')->nullable()->after('bedrooms'); // Bathrooms
            $table->tinyInteger('garage_capacity')->nullable()->after('bathrooms'); // Garage Capacity
            $table->tinyInteger('stories')->nullable()->after('garage_capacity'); // Stories
            $table->decimal('lot_size', 10, 2)->nullable()->after('stories'); // Lot Size
        });
    }

    public function down(): void
    {
        Schema::table('model_homes', function (Blueprint $table) {
            $table->dropColumn([
                'floor_plan',
                'community',
                'status',
                'home_address',
                'region',
                'latitude',
                'longitude',
                'area_sqft',
                'bedrooms',
                'bathrooms',
                'garage_capacity',
                'stories',
                'lot_size',
            ]);
        });
    }
};

