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
        'company',
        'billing_frequency',
        'billing_type',
        'cost',
        'billing_month',
        'billing_date',
        'billing_due_days',
        'tax_percentage',
        'invoice_notes',
        'deleted_id',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class, 'company_id')
            ->withDefault(); // avoids errors if company is missing
    }
}
