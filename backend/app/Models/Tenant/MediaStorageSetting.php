<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class MediaStorageSetting extends Model
{
    use SoftDeletes, AuditableFieldsTrait;

    protected $connection = 'tenant';

    public $incrementing = false; // <- Important, UUID is not auto-increment
    protected $keyType = 'string'; // <- UUID is stored as string

    protected $guarded = [];

    protected $casts = [
        'meta' => 'array',
        'connected_at' => 'datetime',
        'disconnected_at' => 'datetime',
    ];

    public const PROVIDER_GOOGLE_DRIVE = 'GOOGLE_DRIVE';
    public const PROVIDER_FILESENTRY = 'FILESENTRY';
    public const PROVIDER_DROPBOX = 'DROPBOX';

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = (string) Str::uuid();
            }
        });
    }
}
