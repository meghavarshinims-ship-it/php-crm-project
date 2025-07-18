<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class RealtorInfo extends Model
{
    use SoftDeletes, AuditableFieldsTrait;
    
    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function realtor()
    {
        return $this->belongsTo(Realtor::class);
    }
}

