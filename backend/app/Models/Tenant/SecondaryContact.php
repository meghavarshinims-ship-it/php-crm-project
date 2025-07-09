<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class SecondaryContact extends Model
{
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
