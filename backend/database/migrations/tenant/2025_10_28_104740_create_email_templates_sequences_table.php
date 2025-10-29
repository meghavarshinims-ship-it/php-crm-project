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
        Schema::create('email_templates_sequences', function (Blueprint $table) {
            $table->id();
            $table->string('template_name')->comment('Name of the email template');
            $table->string('folder')->default('Public Template')->comment('Folder type (e.g. Public Template, Private Template)');
            $table->string('subject')->comment('Email subject line');
            $table->longText('content')->nullable()->comment('Email body HTML/content');
            $table->defaultAuditColumns(); // Custom macro for created_by, modified_by, timestamps, etc.
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_templates_sequences');
    }
};
