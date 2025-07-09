<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class Community extends Model
{
    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_tag', "community_id" ,"contact_id");
    }
}
