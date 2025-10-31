<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->id(); // id bigint unsigned
            $table->unsignedBigInteger('company_id')->index();
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->decimal('paid_amount', 10, 2)->default(0);
            $table->dateTime('created_date')->nullable();
            $table->tinyInteger('due_days')->nullable();
            $table->dateTime('due_date')->nullable();
            $table->dateTime('email_sent_at')->nullable();
            $table->string('status', 16)->nullable();
            $table->string('payment_method', 16)->nullable();
            $table->dateTime('payment_date')->nullable();
            $table->decimal('tax_percentage', 5, 2)->default(0);
            $table->string('billing_frequency', 20)->nullable();
            $table->string('billing_type', 20)->nullable();
            $table->decimal('fixed_price', 10, 2)->default(0);
            $table->decimal('price_per_employee', 10, 2)->default(0);
            $table->integer('number_of_employees')->nullable();
            $table->text('invoice_notes')->nullable();
            $table->timestamps(); // created_at, updated_at DATETIME
            $table->softDeletes(); // adds deleted_at column

        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoices');
    }
};
