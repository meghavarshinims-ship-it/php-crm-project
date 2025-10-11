<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MasterEmployee extends Model
{
    use SoftDeletes;

    protected $connection = 'mysql';
    protected $table = 'employees';

    protected $fillable = [
        'company_id',
        'tenant_employee_id',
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
        'city_id',
        'address',
        'employee_id',
        'profile_picture',
        'date_of_birth',
        'job_title',
        'role_id',
        'salary_type',
        'current_pay',
        'salary_effective_date',
        'emergency_first_name',
        'emergency_last_name',
        'emergency_relationship',
        'emergency_email',
        'emergency_mobile_no',
        'is_active',
        'record_status',
        'created_by',
        'created_ip',
        'updated_by',
        'updated_ip',
        'deleted_by',
        'deleted_ip',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_sales_agent' => 'boolean',
        'is_supervisor' => 'boolean',
        'date_of_birth' => 'date',
        'salary_effective_date' => 'date',
        'current_pay' => 'decimal:2',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    /**
     * Relationship with company
     */
    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    /**
     * Get full name
     */
    public function getFullNameAttribute(): string
    {
        return trim($this->first_name . ' ' . $this->last_name);
    }
}