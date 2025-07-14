<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class HomeDesign extends Model
{
    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_home_design', "home_design_id", "contact_id");
    }
}
