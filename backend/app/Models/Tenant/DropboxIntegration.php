<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class DropboxIntegration extends Model
{
    use SoftDeletes, AuditableFieldsTrait;

    protected $connection = 'tenant';

    public $incrementing = false; // <- Important, UUID is not auto-increment
    protected $keyType = 'string'; // <- UUID is stored as string

    protected $guarded = [];

    protected $casts = [
        'token_expires_at' => 'datetime',
    ];

    // Helpers
    public function setAccessTokenAttribute($value) { $this->attributes['access_token_enc'] = Crypt::encryptString($value); }
    public function setRefreshTokenAttribute($value) { $this->attributes['refresh_token_enc'] = Crypt::encryptString($value); }

    public function getAccessTokenAttribute() { return Crypt::decryptString($this->access_token_enc); }
    public function getRefreshTokenAttribute() { return Crypt::decryptString($this->refresh_token_enc); }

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
