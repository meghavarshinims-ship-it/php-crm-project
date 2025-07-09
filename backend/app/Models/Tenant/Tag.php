<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class Tag extends Model
{
    protected $connection = 'tenant';

    protected $fillable = ['name'];

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_tag', "tag_id", "contact_id");
    }
}
