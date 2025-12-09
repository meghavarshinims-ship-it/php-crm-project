<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::create('workspace_settings', function (Blueprint $table) {
            $table->id();
            $table->string('email');
            $table->string('provider');
            $table->string('client_id')->nullable();
            $table->string('client_secret')->nullable();
            $table->string('redirect_uri')->nullable();
            $table->string('tenant_id')->nullable();
            $table->longText('access_token')->nullable();
            $table->longText('refresh_token')->nullable();
            $table->dateTime('token_expires_at')->nullable();
            $table->boolean('publish_at')->default(false);
            $table->boolean('status')->default(false);
            $table->defaultAuditColumns();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workspace_settings');
    }
};
