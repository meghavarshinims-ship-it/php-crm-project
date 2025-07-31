<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class RealtorInfo extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait;
    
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

