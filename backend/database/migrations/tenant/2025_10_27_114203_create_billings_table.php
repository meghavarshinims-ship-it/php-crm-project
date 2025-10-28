<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('billings', function (Blueprint $table) {
            
            $table->bigIncrements('id');
            $table->string('company');
            $table->string('billing_frequency', 20)->nullable();
            $table->string('billing_type', 20)->nullable();
            $table->decimal('cost', 10, 2)->default(0.00);
            $table->tinyInteger('billing_month')->default(1);
            $table->tinyInteger('billing_date')->default(1);
            $table->tinyInteger('billing_due_days')->default(1);
            $table->decimal('tax_percentage', 5, 2); // number
            $table->text('invoice_notes')->nullable(); // textarea
            $table->dateTime('created_at')->nullable();
            $table->dateTime('updated_at')->nullable();
            $table->tinyInteger('deleted_id')->default(0);
             $table->boolean('is_delete')->default(0);
            $table->softDeletes();

        });
    }

    public function down(): void
    {
        Schema::dropIfExists('billings');
    }
};
