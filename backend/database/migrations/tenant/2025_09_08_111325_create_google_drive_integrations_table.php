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
        Schema::create('google_drive_integrations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('client_id')->nullable();
            $table->text('client_secret_enc')->nullable();   // encrypted
            $table->text('refresh_token_enc')->nullable();   // encrypted

            $table->string('root_folder_id')->nullable(); // optional: where to store tenant files
            $table->string('account_email')->nullable();
            $table->string('account_name')->nullable();

            $table->unsignedBigInteger('connected_by')->nullable(); // tenant user id (optional)
            $table->timestamp('token_expires_at')->nullable();      // not required for refresh_token flow
            $table->defaultAuditColumns();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('google_drive_integrations');
    }
};
