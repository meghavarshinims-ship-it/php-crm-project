<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Invoice extends Model
{
    use HasFactory;

    protected $table = 'invoices';

    protected $fillable = [
        'company_id',
        'total_amount',
        'paid_amount',
        'created_date',
        'due_days',
        'due_date',
        'email_sent_at',
        'status',
        'payment_method',
        'payment_date',
        'tax_percentage',
        'billing_frequency',
        'billing_type',
        'fixed_price',
        'price_per_employee',
        'number_of_employees',
        'invoice_notes',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'created_date' => 'datetime',
        'due_date' => 'datetime',
        'email_sent_at' => 'datetime',
        'payment_date' => 'datetime',
        'tax_percentage' => 'decimal:2',
        'fixed_price' => 'decimal:2',
        'price_per_employee' => 'decimal:2',
        'due_days' => 'integer',
        'number_of_employees' => 'integer',
    ];

    // Company relationship
    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    // Stripe Payments relationship - ADD THIS
    public function stripePayments(): HasMany
    {
        return $this->hasMany(StripePayment::class, 'invoice_id');
    }

    // Payments relationship (alias for stripePayments)
    public function payments(): HasMany
    {
        return $this->stripePayments();
    }

    /**
     * Check if invoice is paid
     */
    public function isPaid(): bool
    {
        return $this->status === 'paid';
    }

    /**
     * Check if invoice is partially paid
     */
    public function isPartiallyPaid(): bool
    {
        return $this->status === 'partially_paid';
    }

    /**
     * Check if invoice is unpaid
     */
    public function isUnpaid(): bool
    {
        return $this->status === 'unpaid';
    }

    /**
     * Calculate total paid amount from stripe payments
     */
    public function calculateTotalPaid(): float
    {
        return $this->stripePayments()->completed()->sum('amount');
    }

    /**
     * Calculate remaining balance
     */
    public function calculateRemainingBalance(): float
    {
        $taxAmount = $this->total_amount * ($this->tax_percentage / 100);
        $grandTotal = $this->total_amount + $taxAmount;
        $totalPaid = $this->calculateTotalPaid();
        
        return max(0, $grandTotal - $totalPaid);
    }

    /**
     * Get invoice status based on payments
     */
    public function getPaymentStatus(): string
    {
        $remainingBalance = $this->calculateRemainingBalance();
        
        if ($remainingBalance <= 0) {
            return 'paid';
        } elseif ($this->calculateTotalPaid() > 0) {
            return 'partially_paid';
        } else {
            return 'unpaid';
        }
    }
}