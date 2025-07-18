<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Notifications\Notifiable;
use Illuminate\Foundation\Auth\User as Authenticatable;

class Employee extends Authenticatable
{
    use HasApiTokens, Notifiable, AuditableFieldsTrait;

    protected $connection = 'tenant';

    protected $fillable = [
        'username',
        'password',
        'first_name',
        'last_name',
        'work_email',
        'personal_email',
        'mobile_no',
        'work_phone_no',
        'country_id',
        'state_id',
        'city',
        'address',
        'employee_id',
        'profile_picture',
        'date_of_birth',
        'job_title',
        'salary_type',
        'current_pay',
        'salary_effective_date',
        'emergency_first_name',
        'emergency_last_name',
        'emergency_relationship',
        'emergency_email',
        'emergency_mobile_no',
        'role_id',
        'is_active',
        'permissions',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'salary_effective_date' => 'date',
        'is_active' => 'boolean',
        'permissions' => 'array'
    ];


    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }

    public function state(): BelongsTo
    {
        return $this->belongsTo(State::class);
    }
    public function role()
    {
      return $this->belongsTo(Role::class, 'role_id');
    }
    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_employee');
    }
}
