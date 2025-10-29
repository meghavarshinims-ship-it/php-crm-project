<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('resellers', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('name');
            $table->string('contact_person')->nullable();
            $table->string('phone_number', 20)->nullable();
            $table->string('email')->unique();
            $table->string('reseller_logo')->nullable();

            // Common fields
            $table->timestamps(); // created_at & updated_at
            $table->softDeletes(); // deleted_at for soft delete
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resellers');
    }
};

