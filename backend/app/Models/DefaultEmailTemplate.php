<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class DefaultEmailTemplate extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'default_email_templates';

    protected $fillable = [
        'template_name',
        'content',
        'record_status',
        'created_by',
        'created_ip',
        'updated_by',
        'updated_ip',
        'deleted_by',
        'deleted_ip',
    ];

    // Scope to get only active records
    public function scopeActive($query)
    {
        return $query->where('record_status', 1);
    }
}
