<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class RealtorInfo extends Model
{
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

