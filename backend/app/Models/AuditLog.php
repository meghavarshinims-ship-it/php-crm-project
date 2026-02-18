<?php

namespace App\Models;

use OwenIt\Auditing\Models\Audit as BaseAudit;

class AuditLog extends BaseAudit
{
    protected $table = 'audit_logs';
    protected $connection = 'mysql';

    public function getConnectionName(): string
    {
        return 'mysql';
    }

    public function getTable(): string
    {
        return 'audit_logs';
    }

    protected $guarded = [];

    protected $casts = [
        'old_values' => 'array',
        'new_values' => 'array',
        'auditable_id' => 'integer',
        'user_id' => 'integer',
    ];
}
