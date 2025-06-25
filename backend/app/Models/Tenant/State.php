<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class State extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'country_id',
        'name',
        'iso_code',
    ];

    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }
}
