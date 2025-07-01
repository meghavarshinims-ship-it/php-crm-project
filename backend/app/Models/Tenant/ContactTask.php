<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class ContactTask extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'contact_id', 'title', 'description', 'due_date', 'is_completed'
    ];

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }
}
