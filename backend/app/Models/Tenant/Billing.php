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
        'company_id',
        'company_type',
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
        return $this->belongsTo(\App\Models\Tenant::class, 'company_id')
            ->where('is_delete', 0);
    }
}
