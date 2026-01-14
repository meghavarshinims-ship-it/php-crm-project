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
        Schema::table('products', function (Blueprint $table) {
            // Index for search queries on product_name
            $table->index('product_name', 'idx_product_name');
            
            // Index for search queries on product_code
            $table->index('product_code', 'idx_product_code');
            
            // Index for filtering by owner
            $table->index('owner_id', 'idx_owner_id');
            
            // Index for filtering by handler
            $table->index('handler_id', 'idx_handler_id');
            
            // Index for filtering by category
            $table->index('category_id', 'idx_category_id');
            
            // Index for filtering active products
            $table->index('is_active', 'idx_is_active');
            
            // Composite index for sorting by created_at (most common)
            $table->index(['created_at', 'id'], 'idx_created_at_id');
            
            // Composite index for active products with category
            $table->index(['is_active', 'category_id'], 'idx_active_category');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('idx_product_name');
            $table->dropIndex('idx_product_code');
            $table->dropIndex('idx_owner_id');
            $table->dropIndex('idx_handler_id');
            $table->dropIndex('idx_category_id');
            $table->dropIndex('idx_is_active');
            $table->dropIndex('idx_created_at_id');
            $table->dropIndex('idx_active_category');
        });
    }
};
