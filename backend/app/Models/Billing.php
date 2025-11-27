<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Billing extends Model
{
    use HasFactory, SoftDeletes;

   protected $fillable = [
    'company_id',
    'billing_frequency',
    'billing_type',
    'cost',
    'billing_month',
    'billing_date',
    'billing_due_days',
    'tax_percentage',
    'invoice_notes',
    'total',
    'stop_generating_invoice',
];

// Remove these from casts as they're handled by softDeletes()
// 'deleted_id' and 'is_delete' are no longer needed

    protected $casts = [
        'cost' => 'decimal:2',
        'tax_percentage' => 'decimal:2',
        'billing_date' => 'integer',
        'billing_month' => 'integer',
        'billing_due_days' => 'integer',
        'is_delete' => 'boolean',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'stop_generating_invoice' => 'integer',
    ];

    /**
     * Relationship with Company model
     */
    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    /**
     * Scope to get only non-deleted records
     */
    public function scopeActive($query)
    {
        return $query->where('is_delete', 0);
    }

    /**
     * Get billing frequency options
     */
    public static function getBillingFrequencyOptions()
    {
        return [
            'monthly' => 'Monthly',
            'quarterly' => 'Quarterly',
            'yearly' => 'Yearly',
        ];
    }

    /**
     * Get billing type options
     */
    public static function getBillingTypeOptions()
    {
        return [
            'flat' => 'Flat Rate',
            'employee' => 'Per Employee',
        ];
    }

    /**
     * Get month options
     */
    public static function getMonthOptions()
    {
        return [
            1 => 'January',
            2 => 'February',
            3 => 'March',
            4 => 'April',
            5 => 'May',
            6 => 'June',
            7 => 'July',
            8 => 'August',
            9 => 'September',
            10 => 'October',
            11 => 'November',
            12 => 'December',
        ];
    }

    /**
     * Calculate total amount with tax
     */
    public function getTotalAmountAttribute()
    {
        $taxAmount = $this->cost * ($this->tax_percentage / 100);
        return $this->cost + $taxAmount;
    }

    /**
     * Get formatted cost
     */
    public function getFormattedCostAttribute()
    {
        return '$' . number_format($this->cost, 2);
    }

    /**
     * Get formatted total amount
     */
    public function getFormattedTotalAmountAttribute()
    {
        return '$' . number_format($this->total_amount, 2);
    }

    /**
     * Check if billing is active
     */
    public function getIsActiveAttribute()
    {
        return $this->is_delete == 0;
    }
     public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
       public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }

}