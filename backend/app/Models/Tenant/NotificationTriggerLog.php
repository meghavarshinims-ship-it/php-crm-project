<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class NotificationTriggerLog extends Model
{
    protected $connection = 'tenant';
    
    protected $table = 'notification_trigger_logs';

    protected $fillable = [
        'trigger_id',
        'contact_id',
        'sent_type',
        'sent_at',
        'status',
        'response'
    ];

    protected $casts = [
        'sent_at' => 'datetime',
    ];

    public function trigger()
    {
        return $this->belongsTo(NotificationTrigger::class, 'trigger_id');
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class, 'contact_id');
    }
}
