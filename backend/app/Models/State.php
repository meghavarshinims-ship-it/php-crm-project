<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class State extends Model
{
    protected $connection = 'mysql';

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
