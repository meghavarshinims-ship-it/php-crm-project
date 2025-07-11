<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SecondaryContact extends Model
{
    use SoftDeletes;
    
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
