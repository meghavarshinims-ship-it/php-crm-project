<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class Note extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'contact_id',
        'note',
    ];

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }
}
