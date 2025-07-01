<?php
namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class Sms extends Model
{
    protected $connection = 'tenant';

    protected $fillable = ['to_mobile', 'message'];

    public function smsable()
    {
        return $this->morphTo();
    }
}
