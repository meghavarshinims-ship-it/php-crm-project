<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CompanySubDomain extends Model
{
    use HasFactory;

    protected $table = 'company_sub_domain_logo';

    protected $fillable = [
        'company_name',
        'sub_domain',
        'logo',
    ];
}