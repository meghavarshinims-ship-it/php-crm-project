<?php

namespace App\Services;

use App\Models\Tenant\Role;

class RoleService
{
    /**
     * Get a role by its slug.
     */
    public function getRoleBySlug(string $slug): ?Role
    {
        return Role::on('tenant')->where('slug', $slug)->first();
    }

    /**
     * Get a role's permissions by role ID.
     */
    public function getPermissionById(int $roleId)
    {
        $role = Role::on('tenant')->find($roleId);
        return $role ? $role->permission : null;
    }

    /**
     * Get a role's permissions by slug.
     */
    public function getPermissionBySlug(string $slug)
    {
        $role = $this->getRoleBySlug($slug);
        return $role ? $role->permission : null;
    }
}
