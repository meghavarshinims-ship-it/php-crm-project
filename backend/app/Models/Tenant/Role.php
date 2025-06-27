<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class Role extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'slug',
        'description',
        'permissions'
    ];

    protected $casts = [
        'permissions' => 'array'
    ];
    public function employees(){
        return $this->hasMany(Employee::class, 'role_id');
    }
}
