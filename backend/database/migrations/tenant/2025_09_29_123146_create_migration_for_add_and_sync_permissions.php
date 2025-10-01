<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\Tenant\Permission;
use App\Models\Tenant\Role;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Update existing permission "model_homes.access"
        $permission = Permission::where('name', 'model_homes.access')->first();
        if ($permission) {
            $permission->update([
                'name' => 'home_builder.model_homes',
                'display_name' => 'Model Homes',
                'module' => 'home_builder',
            ]);
        }

        // 2. Insert new home_builder permissions
        $newPermissions = [
            ['name' => 'home_builder.community', 'display_name' => 'Community', 'module' => 'home_builder', 'action' => 'access'],
            ['name' => 'home_builder.home_designs', 'display_name' => 'Home Designs', 'module' => 'home_builder', 'action' => 'access'],
            ['name' => 'home_builder.qmi_brochure', 'display_name' => 'QMI Brochure', 'module' => 'home_builder', 'action' => 'access'],
            ['name' => 'settings.calendar_master', 'display_name' => 'Calendar Master', 'module' => 'settings', 'action' => 'access'],

        ];

        foreach ($newPermissions as $perm) {
            Permission::firstOrCreate(['name' => $perm['name']], $perm);
        }

        // 3. Reassign permissions
        $allPermissions = Permission::all();

        // Assign all permissions to Super Admin
        $superAdminRole = Role::where('slug', 'super_admin')->first();
        if ($superAdminRole) {
            $superAdminRole->permissions()->sync($allPermissions->pluck('id'));
        }

        // Employee-type permissions (exclude 'settings' and 'employees')
        $employeePermissions = $allPermissions->whereNotIn('module', ['settings', 'employees'])->pluck('id');

        foreach (['general_user', 'sales_agent', 'supervisor'] as $slug) {
            $role = Role::where('slug', $slug)->first();
            if ($role) {
                $role->permissions()->sync($employeePermissions);
            }
        }
    }

    public function down(): void
    {
        // Rollback: revert to old "model_homes.access"
        $permission = Permission::where('name', 'home_builder.model_homes')->first();
        if ($permission) {
            $permission->update([
                'name' => 'model_homes.access',
                'display_name' => 'Model Homes',
                'module' => 'model_homes',
                
            ]);
        }

        // Remove the new permissions
        Permission::whereIn('name', [
            'home_builder.community',
            'home_builder.home_designs',
            'home_builder.qmi_brochure',
            'settings.calendar_master',
        ])->delete();
    }
};
