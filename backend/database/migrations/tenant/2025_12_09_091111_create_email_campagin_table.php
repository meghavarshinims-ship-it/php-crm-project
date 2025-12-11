<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::create('email_campagin_settings', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('workspace_id')->nullable();
            $table->string('provider');
            $table->string('email');
            $table->string('mail_mailer')->nullable();
            $table->string('mail_scheme')->nullable();
            $table->string('mail_host')->nullable();
            $table->integer('mail_port')->nullable();
            $table->string('mail_username')->nullable();
            $table->string('mail_password')->nullable();
            $table->string('mail_from_address')->nullable();
            $table->string('mail_from_name')->nullable();
            $table->string('mail_support_address')->nullable();
            $table->string('mail_no_reply_address')->nullable();
            $table->dateTime('token_expires_at')->nullable();
            $table->boolean('publish_at')->default(false);
            $table->boolean('status')->default(false);
            $table->longText('access_token')->nullable();
            $table->longText('refresh_token')->nullable();
            $table->text('scopes')->nullable();
            $table->longText('token_id')->nullable();
            $table->defaultAuditColumns();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('email_campagin_settings');
    }
};
