<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('billings', function (Blueprint $table) {
            
            $table->id();
            $table->string('company_type'); // dropdown
            $table->string('company'); // dropdown
            $table->string('billing_frequency'); // dropdown
            $table->string('billing_type'); // dropdown
            $table->decimal('billing_type_cost', 10, 2); // number
            $table->date('billing_generation_date'); // date
            $table->integer('payment_due_days'); // number
            $table->decimal('tax_percentage', 5, 2); // number
            $table->decimal('total_amount', 10, 2); // total $
            $table->text('invoice_notes')->nullable(); // textarea
            $table->timestamps();
            $table->softDeletes(); // in your migration

        });
    }

    public function down(): void
    {
        Schema::dropIfExists('billings');
    }
};
