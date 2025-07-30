<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;

class SecondaryContact extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait;
    
    protected $connection = 'tenant';

    protected $fillable = [
        'contact_id',
        'first_name',
        'last_name',
        'relationship',
        'mobile_no',
        'email',
    ];

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }
}
