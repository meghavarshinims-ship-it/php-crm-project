<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AiLog extends Model
{
    use HasFactory;

   protected $fillable = [
    'action',
    'request_text',
    'response_text',
    'status',
    'model',
    'total_token_use',
    'user_id',
    'agent_id',
    'contact_id'
];

    // Optional: Link to user
    public function user()
    {
        return $this->belongsTo(User::class);
    }
}

