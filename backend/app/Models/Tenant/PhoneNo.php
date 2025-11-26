<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class PhoneNo extends Model
{
    protected $connection = 'tenant';
     protected $fillable = [
        'phone_no',
        'friendly_name',
        'sms',
        'mms',
        'voice',
        'record_status',
        'country_name',
        'purchased_region',
        'country_code'
    ];
}
