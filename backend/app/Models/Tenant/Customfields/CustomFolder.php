<?php

namespace App\Models\Tenant\Customfields;

use Illuminate\Database\Eloquent\Model;
use App\Enums\CustomFolderType;

class CustomFolder extends Model
{
    protected $table = 'custom_folders';
    protected $connection = 'tenant';

    protected $fillable = [
        'key',
        'type',
        'deletable',
        'fields'
    ];

    protected $casts = [
        'fields' => 'array',
        'deletable' => 'boolean',
        'type' => CustomFolderType::class
    ];
}
