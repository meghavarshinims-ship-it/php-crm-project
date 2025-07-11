<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class City extends Model
{
    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_city', "city_id", "contact_id");
    }
}
