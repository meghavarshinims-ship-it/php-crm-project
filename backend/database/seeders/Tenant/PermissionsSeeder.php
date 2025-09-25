<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\Permission;
use App\Models\Tenant\Role;
use DB;

class PermissionsSeeder extends Seeder
{
    // public function run()
    // {
    //     $permissions = [
    //         // Dashboard
    //         ['name' => 'dashboard.view', 'display_name' => 'View Dashboard', 'module' => 'dashboard', 'action' => 'view'],
            
    //         // Calendar
    //         ['name' => 'calendar.view', 'display_name' => 'View Calendar', 'module' => 'calendar', 'action' => 'view'],
    //         ['name' => 'calendar.create', 'display_name' => 'Create Calendar Events', 'module' => 'calendar', 'action' => 'create'],
    //         ['name' => 'calendar.edit', 'display_name' => 'Edit Calendar Events', 'module' => 'calendar', 'action' => 'edit'],
    //         ['name' => 'calendar.delete', 'display_name' => 'Delete Calendar Events', 'module' => 'calendar', 'action' => 'delete'],
            
    //         // Contacts
    //         ['name' => 'contacts.view', 'display_name' => 'View Contacts', 'module' => 'contacts', 'action' => 'view'],
    //         ['name' => 'contacts.create', 'display_name' => 'Create Contacts', 'module' => 'contacts', 'action' => 'create'],
    //         ['name' => 'contacts.edit', 'display_name' => 'Edit Contacts', 'module' => 'contacts', 'action' => 'edit'],
    //         ['name' => 'contacts.delete', 'display_name' => 'Delete Contacts', 'module' => 'contacts', 'action' => 'delete'],
    //         ['name' => 'contacts.import', 'display_name' => 'Import Contacts', 'module' => 'contacts', 'action' => 'import'],
    //         ['name' => 'contacts.export', 'display_name' => 'Export Contacts', 'module' => 'contacts', 'action' => 'export'],
    //         ['name' => 'contacts.send_messages', 'display_name' => 'Send Messages to Contacts', 'module' => 'contacts', 'action' => 'send_messages'],
    //         ['name' => 'contacts.make_calls', 'display_name' => 'Make Calls to Contacts', 'module' => 'contacts', 'action' => 'make_calls'],
            
    //         // Employees
    //         ['name' => 'employees.view', 'display_name' => 'View Employees', 'module' => 'employees', 'action' => 'view'],
    //         ['name' => 'employees.create', 'display_name' => 'Create Employees', 'module' => 'employees', 'action' => 'create'],
    //         ['name' => 'employees.edit', 'display_name' => 'Edit Employees', 'module' => 'employees', 'action' => 'edit'],
    //         ['name' => 'employees.delete', 'display_name' => 'Delete Employees', 'module' => 'employees', 'action' => 'delete'],
    //         ['name' => 'employees.terminate', 'display_name' => 'Terminate Employees', 'module' => 'employees', 'action' => 'terminate'],
            
    //         // Opportunities
    //         ['name' => 'opportunities.view', 'display_name' => 'View Opportunities', 'module' => 'opportunities', 'action' => 'view'],
    //         ['name' => 'opportunities.create', 'display_name' => 'Create Opportunities', 'module' => 'opportunities', 'action' => 'create'],
    //         ['name' => 'opportunities.edit', 'display_name' => 'Edit Opportunities', 'module' => 'opportunities', 'action' => 'edit'],
    //         ['name' => 'opportunities.delete', 'display_name' => 'Delete Opportunities', 'module' => 'opportunities', 'action' => 'delete'],
    //         ['name' => 'opportunities.import', 'display_name' => 'Import Opportunities', 'module' => 'opportunities', 'action' => 'import'],
    //         ['name' => 'opportunities.export', 'display_name' => 'Export Opportunities', 'module' => 'opportunities', 'action' => 'export'],
    //         ['name' => 'opportunities.reorder', 'display_name' => 'Reorder Opportunities', 'module' => 'opportunities', 'action' => 'reorder'],
            
    //         // Reports
    //         ['name' => 'reports.view', 'display_name' => 'View Reports', 'module' => 'reports', 'action' => 'view'],
    //         ['name' => 'reports.export', 'display_name' => 'Export Reports', 'module' => 'reports', 'action' => 'export'],
            
    //         // Sites (Communities)
    //         ['name' => 'sites.view', 'display_name' => 'View Sites/Communities', 'module' => 'sites', 'action' => 'view'],
    //         ['name' => 'sites.create', 'display_name' => 'Create Sites/Communities', 'module' => 'sites', 'action' => 'create'],
    //         ['name' => 'sites.edit', 'display_name' => 'Edit Sites/Communities', 'module' => 'sites', 'action' => 'edit'],
    //         ['name' => 'sites.delete', 'display_name' => 'Delete Sites/Communities', 'module' => 'sites', 'action' => 'delete'],
    //         ['name' => 'sites.export', 'display_name' => 'Export Sites/Communities', 'module' => 'sites', 'action' => 'export'],
            
    //         // Email Marketing
    //         ['name' => 'email_marketing.view', 'display_name' => 'View Email Marketing', 'module' => 'email_marketing', 'action' => 'view'],
    //         ['name' => 'email_marketing.create', 'display_name' => 'Create Email Campaigns', 'module' => 'email_marketing', 'action' => 'create'],
    //         ['name' => 'email_marketing.edit', 'display_name' => 'Edit Email Campaigns', 'module' => 'email_marketing', 'action' => 'edit'],
    //         ['name' => 'email_marketing.delete', 'display_name' => 'Delete Email Campaigns', 'module' => 'email_marketing', 'action' => 'delete'],
    //         ['name' => 'email_marketing.send', 'display_name' => 'Send Email Campaigns', 'module' => 'email_marketing', 'action' => 'send'],
    //         ['name' => 'email_marketing.templates', 'display_name' => 'Manage Email Templates', 'module' => 'email_marketing', 'action' => 'templates'],
            
    //         // Media Storage
    //         ['name' => 'media_storage.view', 'display_name' => 'View Media Storage', 'module' => 'media_storage', 'action' => 'view'],
    //         ['name' => 'media_storage.upload', 'display_name' => 'Upload Media', 'module' => 'media_storage', 'action' => 'upload'],
    //         ['name' => 'media_storage.delete', 'display_name' => 'Delete Media', 'module' => 'media_storage', 'action' => 'delete'],
            
    //         // Reputation
    //         ['name' => 'reputation.view', 'display_name' => 'View Reputation', 'module' => 'reputation', 'action' => 'view'],
    //         ['name' => 'reputation.manage', 'display_name' => 'Manage Reputation', 'module' => 'reputation', 'action' => 'manage'],
            
    //         // Settings & Configuration
    //         ['name' => 'settings.view', 'display_name' => 'View Settings', 'module' => 'settings', 'action' => 'view'],
    //         ['name' => 'settings.edit', 'display_name' => 'Edit Settings', 'module' => 'settings', 'action' => 'edit'],
    //         ['name' => 'settings.business_profile', 'display_name' => 'Manage Business Profile', 'module' => 'settings', 'action' => 'business_profile'],
    //         ['name' => 'settings.employee_profile', 'display_name' => 'Manage Employee Profile', 'module' => 'settings', 'action' => 'employee_profile'],
            
    //         // Master Data Management
    //         ['name' => 'master_data.view', 'display_name' => 'View Master Data', 'module' => 'master_data', 'action' => 'view'],
    //         ['name' => 'master_data.edit', 'display_name' => 'Edit Master Data', 'module' => 'master_data', 'action' => 'edit'],
            
    //         // Tasks & Activities
    //         ['name' => 'tasks.view', 'display_name' => 'View Tasks', 'module' => 'tasks', 'action' => 'view'],
    //         ['name' => 'tasks.create', 'display_name' => 'Create Tasks', 'module' => 'tasks', 'action' => 'create'],
    //         ['name' => 'tasks.edit', 'display_name' => 'Edit Tasks', 'module' => 'tasks', 'action' => 'edit'],
    //         ['name' => 'tasks.delete', 'display_name' => 'Delete Tasks', 'module' => 'tasks', 'action' => 'delete'],
            
    //         // Notes
    //         ['name' => 'notes.view', 'display_name' => 'View Notes', 'module' => 'notes', 'action' => 'view'],
    //         ['name' => 'notes.create', 'display_name' => 'Create Notes', 'module' => 'notes', 'action' => 'create'],
    //         ['name' => 'notes.edit', 'display_name' => 'Edit Notes', 'module' => 'notes', 'action' => 'edit'],
    //         ['name' => 'notes.delete', 'display_name' => 'Delete Notes', 'module' => 'notes', 'action' => 'delete'],
            
    //         // Appointments
    //         ['name' => 'appointments.view', 'display_name' => 'View Appointments', 'module' => 'appointments', 'action' => 'view'],
    //         ['name' => 'appointments.create', 'display_name' => 'Create Appointments', 'module' => 'appointments', 'action' => 'create'],
    //         ['name' => 'appointments.edit', 'display_name' => 'Edit Appointments', 'module' => 'appointments', 'action' => 'edit'],
    //         ['name' => 'appointments.delete', 'display_name' => 'Delete Appointments', 'module' => 'appointments', 'action' => 'delete'],
    //     ];

    //     foreach ($permissions as $permission) {
    //         Permission::updateOrCreate(
    //             ['name' => $permission['name']],
    //             $permission
    //         );
    //     }

    //     // Assign permissions to Super Admin role
    //     $superAdminRole = Role::where('slug', 'super_admin')->first();
    //     if ($superAdminRole) {
    //         $allPermissions = Permission::all();
    //         $superAdminRole->permissions()->sync($allPermissions->pluck('id'));
    //     }

    //     // Assign limited permissions to Employee role
    //     $employeeRole = Role::where('slug', 'employee')->first();
    //     if ($employeeRole) {
    //         $employeePermissions = Permission::whereIn('name', [
    //             'dashboard.view',
    //             'calendar.view',
    //             'calendar.create',
    //             'calendar.edit',
    //             'contacts.view',
    //             'contacts.create',
    //             'contacts.edit',
    //             'contacts.send_messages',
    //             'contacts.make_calls',
    //             'opportunities.view',
    //             'opportunities.create',
    //             'opportunities.edit',
    //             'tasks.view',
    //             'tasks.create',
    //             'tasks.edit',
    //             'notes.view',
    //             'notes.create',
    //             'notes.edit',
    //             'appointments.view',
    //             'appointments.create',
    //             'appointments.edit',
    //             'settings.employee_profile'
    //         ])->get();
    //         $employeeRole->permissions()->sync($employeePermissions->pluck('id'));
    //     }
    // }
    public function run()
    {
        // Disable foreign key checks to safely delete
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');

        // Clear existing pivot table and permissions
        DB::table('role_permissions')->delete();
        Permission::query()->delete();

        // Re-enable foreign key checks
        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        // Define permissions (one per module)
        $permissions = [
            ['name' => 'dashboard.access', 'display_name' => 'Dashboard', 'module' => 'dashboard', 'action' => 'access'],
            ['name' => 'calendar.access', 'display_name' => 'Calendar', 'module' => 'calendar', 'action' => 'access'],
            ['name' => 'media_storage.access', 'display_name' => 'Media Storage', 'module' => 'media_storage', 'action' => 'access'],
            ['name' => 'contacts.access', 'display_name' => 'Contacts', 'module' => 'contacts', 'action' => 'access'],
            ['name' => 'employees.access', 'display_name' => 'Employees', 'module' => 'employees', 'action' => 'access'],
            ['name' => 'sites.access', 'display_name' => 'Sites/Communities', 'module' => 'sites', 'action' => 'access'],
            ['name' => 'opportunities.access', 'display_name' => 'Opportunities', 'module' => 'opportunities', 'action' => 'access'],
            ['name' => 'model_homes.access', 'display_name' => 'Model Homes', 'module' => 'model_homes', 'action' => 'access'],
            ['name' => 'settings.business_profile', 'display_name' => 'Business Profile Settings', 'module' => 'settings', 'action' => 'access'],
            ['name' => 'settings.software_integration', 'display_name' => 'Software Integration Settings', 'module' => 'settings', 'action' => 'access'],
            ['name' => 'settings.whatsapp_business', 'display_name' => 'WhatsApp Business Settings', 'module' => 'settings', 'action' => 'access'],
        ];

        // Insert permissions
        foreach ($permissions as $permission) {
            Permission::create($permission);
        }

        $allPermissions = Permission::all();

        $roles = [
            'super_admin' => 'Super Admin',
            'general_user'    => 'General User',
            'sales_agent' => 'Sales Agent',
            'supervisor'  => 'Supervisor',
        ];

        foreach ($roles as $slug => $name) {
            $role = Role::firstOrCreate(
                ['slug' => $slug],
                ['name' => $name]
            );

            // Protect all roles
            $role->is_protected = true;
            $role->save();
        }

        // Assign all permissions to Super Admin
        $superAdminRole = Role::where('slug', 'super_admin')->first();
        $superAdminRole->permissions()->sync($allPermissions->pluck('id'));

        // Employee-type permissions (exclude 'settings' and 'employees')
        $employeePermissions = $allPermissions->whereNotIn('module', ['settings', 'employees'])->pluck('id');

        // Assign employee permissions to Employee, Sales Agent, and Supervisor
        foreach (['general_user', 'sales_agent', 'supervisor'] as $slug) {
            $role = Role::where('slug', $slug)->first();
            $role->permissions()->sync($employeePermissions);
        }

        $this->command->info('Permissions and roles seeded successfully.');
    }
}