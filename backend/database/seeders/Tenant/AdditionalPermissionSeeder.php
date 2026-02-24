<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\Permission;
use App\Models\Tenant\Role;

class AdditionalPermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [

            // Custom Fields
            [
                'name' => 'settings.custom_fields.access',
                'display_name' => 'Custom Fields',
                'module' => 'settings.custom_fields',
                'action' => 'access'
            ],
            [
                'name' => 'settings.custom_fields.add',
                'display_name' => 'Create Custom Field',
                'module' => 'settings.custom_fields',
                'action' => 'add'
            ],
            [
                'name' => 'settings.custom_fields.edit',
                'display_name' => 'Edit Custom Field',
                'module' => 'settings.custom_fields',
                'action' => 'edit'
            ],
            [
                'name' => 'settings.custom_fields.view',
                'display_name' => 'View Custom Fields',
                'module' => 'settings.custom_fields',
                'action' => 'view'
            ],
            [
                'name' => 'settings.custom_fields.delete',
                'display_name' => 'Delete Custom Field',
                'module' => 'settings.custom_fields',
                'action' => 'delete'
            ],

            // Route Planner
            [
                'name' => 'route_planner.access',
                'display_name' => 'Route Planner',
                'module' => 'route_planner',
                'action' => 'access'
            ],
            [
                'name' => 'route_planner.view',
                'display_name' => 'View Route Planner',
                'module' => 'route_planner',
                'action' => 'view'
            ],
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(
                ['name' => $permission['name']],
                $permission
            );
        }

        // Assign permissions to roles (same style as your main seeder)

        $allPermissions = Permission::whereIn('module', [
            'settings.custom_fields',
            'route_planner'
        ])->get();

        $roles = [
            'super_admin' => 'Super Admin',
            'general_user' => 'General User',
            'administrator' => 'Administrator',
        ];

        foreach ($roles as $slug => $name) {
            $role = Role::where('slug', $slug)->first();

            if ($role) {
                $role->permissions()->syncWithoutDetaching($allPermissions->pluck('id')->toArray());
            }
        }

        $this->command->info('Custom Fields and Route Planner permissions seeded successfully.');
    }
}
