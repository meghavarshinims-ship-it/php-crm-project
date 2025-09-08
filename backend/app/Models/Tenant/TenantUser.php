<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class TenantUser extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $table = 'users';

    protected $fillable = [
        'name',
        'email',
        'password',
        'role_id',
        'is_active',
        'permissions'
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'is_active' => 'boolean',
        'permissions' => 'array'
    ];

    public function isSuperAdmin(): bool
    {
        return $this->role && $this->role->isSuperAdmin();
    }

    public function isAdmin(): bool
    {
        return $this->role && in_array($this->role->slug, ['super_admin', 'admin']);
    }
    public function role()
    {
        return $this->belongsTo(Role::class,'role_id');
    }

    /**
     * Check if user has specific permission
     */
    public function hasPermission(string $permission): bool
    {
        // Super admin has all permissions
        if ($this->isSuperAdmin()) {
            return true;
        }

        // For other roles, check role permissions
        return $this->role ? $this->role->hasPermission($permission) : false;
    }

    /**
     * Get user's permissions
     */
    public function getPermissions(): array
    {
        return $this->role ? $this->role->getPermissionsList() : [];
    }

    /**
     * Check if user can access specific module
     */
    public function canAccess(string $module, string $action = 'view'): bool
    {
        return $this->hasPermission("{$module}.{$action}");
    }
}
