<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ContactUploadLog extends Model
{
    use HasFactory;

    protected $connection = 'tenant';
    protected $table = 'contacts_upload_logs';

    protected $fillable = [
        'upload_id',
        'row_number',
        'status',
        'message',
        'data',
    ];

    protected $casts = [
        'data' => 'array',
    ];

    public function upload()
    {
        return $this->belongsTo(ContactUpload::class, 'contact_upload_id');
    }
}
