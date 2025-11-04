<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AiLog extends Model
{
    use HasFactory;

    // 👇 Use tenant DB connection
    protected $connection = 'tenant';
    protected $table = 'ai_logs';

    protected $fillable = [
        'action',
        'request_text',
        'response_text',
        'status',
        'model',
        'user_id',
        'agent_id',
        'contact_id',
        'total_token_use',
    ];
}