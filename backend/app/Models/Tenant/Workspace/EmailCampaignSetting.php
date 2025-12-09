<?php

namespace App\Models\Tenant\Workspace;

use Illuminate\Database\Eloquent\Model;

class EmailCampaignSetting extends Model
{
    protected $table = 'email_campagin_settings';  
    protected $connection = 'tenant';              

    protected $fillable = [
        'workspace_id',
        'provider',
        'email',
        'mail_mailer',
        'mail_scheme',
        'mail_host',
        'mail_port',
        'mail_username',
        'mail_password',
        'mail_from_address',
        'mail_from_name',
        'mail_support_address',
        'mail_no_reply_address',
        'token_expires_at',
        'publish_at',
        'status',
        'access_token',
        'refresh_token',
        'scopes',
        'token_id',
    ];
}
