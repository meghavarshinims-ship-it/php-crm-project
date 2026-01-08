<?php

namespace App\Models\Tenant\Customfields;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CustomFolderField extends Model
{
    use SoftDeletes;
    protected $table = 'custom_folder_fields';
    protected $connection = 'tenant';

    protected $fillable = [
        'custom_folder_id',
        'key',
        'label',
        'fields',
        'sort_order',
        'deletable'
    ];

    protected $casts = [
        'fields' => 'array',
        'deletable' => 'boolean',
        'sort_order' => 'integer'
    ];

    public function newEloquentBuilder($builder)
    {
        return new \App\Builders\CustomFolderFieldBuilder($builder);
    }

    public function customFolder()
    {
        return $this->belongsTo(CustomFolder::class);
    }
}
