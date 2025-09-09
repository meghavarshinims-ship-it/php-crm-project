<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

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
}
