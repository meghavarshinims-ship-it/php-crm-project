<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ImportJob extends Model
{
    protected $connection = 'mysql';

    protected $guarded = [
        "id"
    ];

    public const TYPE_CONTACT = 'CONTACT';
    public const TYPE_EMPLOYEE = 'EMPLOYEE';
    public const TYPE_OPPORTUNITY = 'OPPORTUNITY';
}
