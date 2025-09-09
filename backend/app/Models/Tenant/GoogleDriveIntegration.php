<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Database\Eloquent\SoftDeletes;

class GoogleDriveIntegration extends Model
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
    public function setClientSecretAttribute($value) { $this->attributes['client_secret_enc'] = Crypt::encryptString($value); }
    public function setRefreshTokenAttribute($value) { $this->attributes['refresh_token_enc'] = Crypt::encryptString($value); }

    public function getClientSecretAttribute() { return Crypt::decryptString($this->client_secret_enc); }
    public function getRefreshTokenAttribute() { return Crypt::decryptString($this->refresh_token_enc); }
}
