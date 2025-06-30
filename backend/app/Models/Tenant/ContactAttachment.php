<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class ContactAttachment extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'contact_id',
        'file_path',
        'file_name',
        'file_type',
    ];

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }
}
