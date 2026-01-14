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
        Schema::connection('tenant')->table('email_templates', function (Blueprint $table) {
            // Index for search queries on name
            $table->index('name', 'idx_et_name');
            
            // Index for search queries on subject
            // $table->index('subject', 'idx_et_subject');
            
            // Index for filtering by category
            $table->index('category', 'idx_et_category');
            
            // Index for filtering by folder
            $table->index('email_template_folder_id', 'idx_et_folder_id');
            
            // Index for sorting by recently updated
            // $table->index('updated_at', 'idx_et_updated_at');
            
            // Composite index for category + name (common for dropdowns)
            // $table->index(['category', 'name'], 'idx_et_cat_name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::connection('tenant')->table('email_templates', function (Blueprint $table) {
            $table->dropIndex('idx_et_name');
            // $table->dropIndex('idx_et_subject');
            $table->dropIndex('idx_et_category');
            $table->dropIndex('idx_et_folder_id');
            // $table->dropIndex('idx_et_updated_at');
            // $table->dropIndex('idx_et_cat_name');
        });
    }
};
