<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Call extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait;

    protected $connection = 'tenant';

    protected $guarded = [
        'id',
    ];
}
