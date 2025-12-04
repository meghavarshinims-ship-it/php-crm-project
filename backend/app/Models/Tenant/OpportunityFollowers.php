<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class OpportunityFollowers extends Model
{
     protected $table = 'opportunity_follower';
     protected $connection = 'tenant';
     protected $fillable = [
        'opportunity_id',
        'follower_id',
        'created_at',
        'created_ip'
    ];
}
