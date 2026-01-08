<?php

namespace App\Models\Tenant\Customfields;

use Illuminate\Database\Eloquent\Model;
use App\Enums\CustomFolderType;
use Illuminate\Database\Eloquent\SoftDeletes;

class CustomFolder extends Model
{
    use SoftDeletes;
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
    public function newEloquentBuilder($builder)
    {
        return new \App\Builders\CustomFolderBuilder($builder);
    }

    public function customFolderFields()
    {
        return $this->hasMany(CustomFolderField::class, 'custom_folder_id', 'id');
    }
}
