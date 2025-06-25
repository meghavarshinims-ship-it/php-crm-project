<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Country extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'iso_code',
    ];

    public function states(): HasMany
    {
        return $this->hasMany(State::class);
    }
}
