<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Carbon\Carbon;

class Billing extends Model
{
    use HasFactory,SoftDeletes;

    protected $fillable = [
        'company_type',
        'company',
        'billing_frequency',
        'billing_type',
        'billing_type_cost',
        'billing_generation_date',
        'payment_due_days',
        'tax_percentage',
        'total_amount',
        'invoice_notes',
    ];
}
