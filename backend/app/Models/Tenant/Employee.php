<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Employee extends Model
{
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
        'employee_roles',
        'salary_type',
        'current_pay',
        'salary_effective_date',
        'emergency_first_name',
        'emergency_last_name',
        'emergency_relationship',
        'emergency_email',
        'emergency_mobile_no',
    ];

    protected $casts = [
        'employee_roles' => 'array',
        'date_of_birth' => 'date',
        'salary_effective_date' => 'date',
    ];

    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }

    public function state(): BelongsTo
    {
        return $this->belongsTo(State::class);
    }
}
