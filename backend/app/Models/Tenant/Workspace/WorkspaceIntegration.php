<?php

namespace App\Models\Tenant\Workspace;

use Illuminate\Database\Eloquent\Model;

class WorkspaceIntegration extends Model
{
    protected $table = 'workspace_settings';
    protected $connection = 'tenant';

    protected $fillable = [
        'email',
        'provider',
        'client_id',
        'client_secret',
        'redirect_uri',
        'tenant_id',
        'access_token',
        'refresh_token',
        'token_expires_at',
    ];
}
