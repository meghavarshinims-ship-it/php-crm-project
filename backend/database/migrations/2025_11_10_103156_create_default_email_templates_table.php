<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('default_email_templates', function (Blueprint $table) {
            $table->id();
            $table->string('template_name')->comment('Name of the email template');
            // $table->string('folder')->default('Public Template')->comment('Folder type (e.g. Public Template, Private Template)');
            // $table->string('subject')->comment('Email subject line');
            $table->longText('content')->nullable()->comment('Email body HTML/content');
            $table->defaultAuditColumns(); // Assuming this adds created_at, updated_at, etc.
        });

        
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('default_email_templates');
    }
};
