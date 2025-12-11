<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class ContactTotal extends Model
{
    protected $connection = 'tenant';
    protected $table = 'contact_totals';
}
