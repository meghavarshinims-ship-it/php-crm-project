<?php

namespace App\Models\Tenant;

use App\Models\City;
use App\Models\Country;
use App\Models\State;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Notifications\Notifiable;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Foundation\Auth\User as Authenticatable;

class Employee extends Authenticatable implements AuditableContract
{
    use HasApiTokens, Notifiable, AuditableFieldsTrait, SoftDeletes, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        'id'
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

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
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
