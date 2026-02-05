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
        Schema::create('dropbox_integrations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('dropbox_user_id')->nullable();
            $table->text('access_token_enc')->nullable();   // encrypted
            $table->text('refresh_token_enc')->nullable();   // encrypted

            $table->string('root_path')->nullable(); // optional: where to store tenant files
            $table->string('account_email')->nullable();
            $table->string('account_name')->nullable();

            $table->unsignedBigInteger('user_id')->nullable(); // tenant user id
            $table->timestamp('token_expires_at')->nullable();
            $table->defaultAuditColumns();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('dropbox_integrations');
    }
};
