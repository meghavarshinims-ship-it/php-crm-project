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
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('product_name');
            $table->string('product_code')->unique(); // Assumed unique per tenant
            $table->boolean('is_active')->default(true);
            
            // Foreign Keys
            $table->foreignId('owner_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('product_type_categories')->nullOnDelete(); 
            // Assuming 'handler' is an employee? Or just a user? Screenshots say "Handler". I'll map to employees for now or use generic user. 
            // Given "Product Owner" is Employee, likely Handler is too.
            $table->foreignId('handler_id')->nullable()->constrained('employees')->nullOnDelete();

            $table->string('vendor_name')->nullable();
            $table->string('manufacturer')->nullable();

            // Dates
            $table->date('sales_start_date')->nullable();
            $table->date('sales_end_date')->nullable();
            $table->date('support_start_date')->nullable();
            $table->date('support_end_date')->nullable();

            // Pricing
            $table->decimal('unit_price', 15, 2)->default(0);
            $table->string('tax')->nullable(); // Dropdown value
            $table->decimal('commission_rate', 5, 2)->default(0);
            $table->boolean('taxable')->default(false);

            // Stock
            $table->string('charge_unit')->nullable(); // Box, Piece, etc.
            $table->integer('quantity_in_stock')->default(0);
            $table->integer('qty_ordered')->default(0);
            $table->integer('reorder_level')->default(0);
            $table->integer('quantity_in_demand')->default(0);

            $table->text('description')->nullable();
            $table->string('image_path')->nullable();

            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
