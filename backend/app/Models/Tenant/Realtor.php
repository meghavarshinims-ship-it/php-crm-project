<?php

namespace App\Models\Tenant;

use App\Builders\RealtorBuilder;
use Illuminate\Database\Eloquent\Model;

class Realtor extends Model
{
    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new RealtorBuilder($builder);
    }
}
