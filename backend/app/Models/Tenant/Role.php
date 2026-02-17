<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'slug', 
        'status',
        'is_protected',
        'description',
        'permission'
    ];

    protected $casts = [
        'permission' => 'array'
    ];

    public function users(): HasMany
    {
        return $this->hasMany(TenantUser::class);
    }

    public function employees(): HasMany
    {
        return $this->hasMany(Employee::class);
    }

    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions');
    }

    /**
     * Check if this role is super admin
     */
    public function isSuperAdmin(): bool
    {
        return in_array($this->slug, ['super_admin', 'super-admin', 'superadmin']);
    }

    /**
     * Check if role has specific permission
     */
    public function hasPermission(string $permission): bool
    {
        // Super admin has all permissions automatically
        if ($this->isSuperAdmin()) {
            return true;
        }

        // For other roles, check database permissions
        return $this->permissions()->where('name', $permission)->exists();
    }

    /**
     * Get all permissions as array for quick access
     */
    public function getPermissionsList(): array
    {
        // Super admin gets all permissions automatically
        if ($this->isSuperAdmin()) {
            return Permission::pluck('name')->toArray();
        }

        // For other roles, get assigned permissions
        return $this->permissions()->pluck('name')->toArray();
    }

    /**
     * Check if role can access specific module and action
     */
    public function canAccess(string $module, string $action = 'view'): bool
    {
        return $this->hasPermission("{$module}.{$action}");
    }
}