<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

Class Invoice extends Model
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

    // Example relation: if you have a Company model
    public function company()
    {
        return $this->belongsTo(\App\Models\Company::class, 'company_id');
    }
}
