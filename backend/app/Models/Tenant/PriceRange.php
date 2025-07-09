<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class PriceRange extends Model
{
    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];
}
