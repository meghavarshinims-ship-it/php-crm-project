<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Permission;
use App\Models\Tenant\Role;

class CompanyPermissionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Define only the company permissions you requested
        $companyPermissions = [
            ['name' => 'company.access', 'display_name' => 'Company', 'module' => 'company', 'action' => 'access'],
            ['name' => 'company.add', 'display_name' => 'Create Company', 'module' => 'company', 'action' => 'add'],
            ['name' => 'company.edit', 'display_name' => 'Edit Company', 'module' => 'company', 'action' => 'edit'],
            ['name' => 'company.view', 'display_name' => 'View Company', 'module' => 'company', 'action' => 'view'],
            ['name' => 'company.delete', 'display_name' => 'Delete Company', 'module' => 'company', 'action' => 'delete'],
        ];

        // Insert or update company permissions
        foreach ($companyPermissions as $permission) {
            Permission::updateOrCreate(
                ['name' => $permission['name']],
                $permission
            );
        }

        // Get all roles to assign permissions
        $superAdminRole = Role::where('slug', 'super_admin')->first();
        $adminRole = Role::where('slug', 'administrator')->first();
        $generalUserRole = Role::where('slug', 'general_user')->first();

        // Get the company permission IDs
        $companyPermissionIds = Permission::where('module', 'company')->pluck('id')->toArray();

        // Assign all company permissions to super_admin
        if ($superAdminRole) {
            $superAdminRole->permissions()->syncWithoutDetaching($companyPermissionIds);
        }

        // Assign view and access permissions to administrator
        if ($adminRole) {
            $adminPermissions = Permission::where('module', 'company')
                ->whereIn('action', ['access', 'view', 'edit'])
                ->pluck('id')
                ->toArray();
            $adminRole->permissions()->syncWithoutDetaching($adminPermissions);
        }

        // Assign only view permission to general_user
        if ($generalUserRole) {
            $generalPermissions = Permission::where('module', 'company')
                ->whereIn('action', ['access', 'view'])
                ->pluck('id')
                ->toArray();
            $generalUserRole->permissions()->syncWithoutDetaching($generalPermissions);
        }

        $this->command->info('Company permissions seeded and assigned to roles successfully.');
    }
}