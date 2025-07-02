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
        Schema::create('contact_properties', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('contact_id');
            $table->unsignedBigInteger('employee_id')->nullable();
            $table->string('subdivision')->nullable();
            $table->string('address1')->nullable();
            $table->string('address2')->nullable();
            $table->string('zip')->nullable();
            $table->string('starting_super')->nullable();
            $table->string('closing_super')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->foreign('contact_id')->references('id')->on('contacts')->onDelete('cascade');
        });
        Schema::create('contact_property_images', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('contact_property_id');
            $table->string('file_path');
            $table->string('file_type')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->foreign('contact_property_id')->references('id')->on('contact_properties')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('contact_properties');
    }
};
