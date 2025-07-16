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

    public function communities()
    {
        return $this->belongsToMany(Community::class, 'community_home_design', "home_design_id", "community_id");
    }
}
