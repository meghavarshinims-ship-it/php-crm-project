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
        Schema::create('filesentries', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string("filesentry_user_id")->nullable();
            $table->string("email")->nullable();
            $table->string("username")->nullable();
            $table->text("password")->nullable();
            $table->string("token")->nullable();
            $table->boolean("is_completed")->nullable();
            $table->timestamp('token_expires_at')->nullable();
            $table->defaultAuditColumns();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('filesentries');
    }
};
