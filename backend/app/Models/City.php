<?php

namespace App\Models;

use App\Models\Tenant\Contact;
use Illuminate\Database\Eloquent\Model;

class City extends Model
{
    protected $connection = 'mysql';

    protected $guarded = [
        "id"
    ];

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_city', "city_id", "contact_id");
    }
}
