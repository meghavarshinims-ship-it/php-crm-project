<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::connection('tenant')->hasTable('saved_routes')) {
            Schema::connection('tenant')->create('saved_routes', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->date('route_date');
                $table->decimal('total_distance', 10, 2)->nullable();
                $table->decimal('estimated_time', 10, 2)->nullable(); // in hours
                $table->unsignedBigInteger('created_by')->nullable();
                $table->integer('version')->default(1);
                $table->timestamps();
                $table->softDeletes();
            });
        }

        if (!Schema::connection('tenant')->hasTable('saved_route_stops')) {
            Schema::connection('tenant')->create('saved_route_stops', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('saved_route_id');
                $table->unsignedBigInteger('appointment_id')->nullable();
                $table->unsignedBigInteger('contact_id')->nullable();
                $table->integer('stop_order');
                $table->decimal('latitude', 10, 8)->nullable();
                $table->decimal('longitude', 11, 8)->nullable();
                $table->timestamps();

                $table->foreign('saved_route_id')->references('id')->on('saved_routes')->onDelete('cascade');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->dropIfExists('saved_route_stops');
        Schema::connection('tenant')->dropIfExists('saved_routes');
    }
};
