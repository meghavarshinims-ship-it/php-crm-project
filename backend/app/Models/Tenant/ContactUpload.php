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
        'completed_at',
        'file_size',
        'type',
        'mapping',
        'total_rows',
        'processed_rows',
        'success_count',
        'error_count',
        'warning_count',
        'processing_status',
        'error_message',

    ];

    protected $casts = [
        'mapping' => 'array',
                'completed_at' => 'datetime',

    ];

    public function user()
    {
        return $this->belongsTo(\App\Models\User::class, 'user_id');
    }
        public function employee()
    {
        return $this->belongsTo(Employee::class, 'user_id', 'id');
    }

}
