<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class ReportSchedule extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'report_name',
        'report_type',
        'duration_type',
        'send_via',
        'recipients',
        'last_sent_at',
        'next_run_at',
        'is_active',
        'created_by'
    ];

    protected $casts = [
        'recipients' => 'array',
        'is_active' => 'boolean',
        'last_sent_at' => 'datetime',
        'next_run_at' => 'datetime',
    ];
}
