<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ModelHome extends Model
{
    use SoftDeletes;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];
}