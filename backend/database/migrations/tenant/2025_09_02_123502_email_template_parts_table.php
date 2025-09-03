<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('email_template_parts', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type')->comment('header, footer');
            $table->longText('html_content');
            $table->json('variables')->nullable();
            $table->string('category')->nullable();
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->json('settings')->nullable()->comment('logo_url, social_links, etc');
            $table->foreignId('created_by')->constrained('users');
            $table->timestamps();
            
            $table->index(['type', 'is_active']);
            $table->unique(['type', 'is_default']);
        });

        // Add header/footer references to email_templates table
        Schema::table('email_templates', function (Blueprint $table) {
            $table->foreignId('header_id')->nullable()->constrained('email_template_parts')->nullOnDelete();
            $table->foreignId('footer_id')->nullable()->constrained('email_template_parts')->nullOnDelete();
            $table->boolean('use_default_header')->default(true);
            $table->boolean('use_default_footer')->default(true);
        });
    }

    public function down()
    {
        Schema::table('email_templates', function (Blueprint $table) {
            $table->dropForeign(['header_id']);
            $table->dropForeign(['footer_id']);
            $table->dropColumn(['header_id', 'footer_id', 'use_default_header', 'use_default_footer']);
        });
        
        Schema::dropIfExists('email_template_parts');
    }
};