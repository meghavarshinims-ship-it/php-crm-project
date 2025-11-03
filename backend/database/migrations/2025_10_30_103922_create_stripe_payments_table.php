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
        Schema::create('stripe_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->onDelete('cascade');
            $table->foreignId('company_id')->constrained()->onDelete('cascade');
            $table->decimal('amount', 10, 2);
            $table->string('payment_method', 50); // REMOVE ->change()
            $table->date('payment_date');
            $table->string('transaction_id')->nullable();
            $table->enum('status', ['paid', 'unpaid', 'partially_paid', 'failed']); // Added 'failed'
            $table->text('notes')->nullable();
            $table->string('stripe_session_id')->nullable(); // Add this for tracking
            $table->timestamps();
            
            $table->index(['invoice_id', 'company_id']);
            $table->index('payment_date');
            $table->index('stripe_session_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('stripe_payments');
    }
};