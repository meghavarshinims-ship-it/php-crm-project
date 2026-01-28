<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Shop extends Model
{
    use HasFactory;

    protected $connection = 'tenant';

    protected $fillable = [
        'shop_domain',
        'api_key',
        'api_secret',
        'access_token',
        'scopes',
        'api_version',
        'installed_at',
        'is_active',
    ];

    protected $casts = [
        'installed_at' => 'datetime',
        'is_active' => 'boolean',
    ];
}
