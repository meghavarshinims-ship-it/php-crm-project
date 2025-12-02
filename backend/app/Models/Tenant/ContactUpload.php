<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;


class ContactUpload extends Model
{
      use HasFactory;
        protected $connection = 'tenant';

    protected $table = 'contacts_uploads';

    protected $fillable = [
        'user_id',
        'file_name',
        'file_path',
        'status',
        'file_size',
        'type'
    ];

}
