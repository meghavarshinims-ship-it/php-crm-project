<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void
{
    Schema::create('billings', function (Blueprint $table) {
        $table->bigIncrements('id');
        $table->foreignId('company_id')->constrained()->onDelete('cascade');
        $table->string('billing_frequency', 20)->nullable();
        $table->string('billing_type', 20)->nullable();
        $table->decimal('cost', 10, 2)->default(0.00);
        $table->tinyInteger('billing_month')->default(1);
        $table->tinyInteger('billing_date')->default(1);
        $table->tinyInteger('billing_due_days')->default(1);
        $table->decimal('tax_percentage', 5, 2);
        $table->text('invoice_notes')->nullable();
        $table->timestamps(); // Use this instead of manual created_at/updated_at
        $table->softDeletes(); // This handles soft deletes automatically
    });
}

    public function down(): void
    {
        Schema::dropIfExists('billings');
    }
};