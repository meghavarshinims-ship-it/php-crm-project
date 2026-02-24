<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\Permission;
use App\Models\Tenant\Role;
use DB;

class TempPermissionsSeeder extends Seeder
{
    public function run()
    {
        // -----------------------------------------------------
        // PERMISSIONS TO INSERT (NO UPDATE)
        // -----------------------------------------------------

        $permissions = [

            // Phone Settings
            ['name' => 'settings.phone.access', 'display_name' => 'Phone Settings', 'module' => 'settings.phone', 'action' => 'access'],
            ['name' => 'settings.phone.add', 'display_name' => 'Create Phone Setting', 'module' => 'settings.phone', 'action' => 'add'],
            ['name' => 'settings.phone.view', 'display_name' => 'View Phone Setting', 'module' => 'settings.phone', 'action' => 'view'],
            ['name' => 'settings.phone.delete', 'display_name' => 'Delete Phone Setting', 'module' => 'settings.phone', 'action' => 'delete'],

            // Billing Settings
            ['name' => 'settings.billing.access', 'display_name' => 'Billing Settings', 'module' => 'settings.billing', 'action' => 'access'],
            ['name' => 'settings.billing.add', 'display_name' => 'Create Billing Setting', 'module' => 'settings.billing', 'action' => 'add'],
            ['name' => 'settings.billing.edit', 'display_name' => 'Edit Billing Setting', 'module' => 'settings.billing', 'action' => 'edit'],
            ['name' => 'settings.billing.view', 'display_name' => 'View Billing Setting', 'module' => 'settings.billing', 'action' => 'view'],
            ['name' => 'settings.billing.delete', 'display_name' => 'Delete Billing Setting', 'module' => 'settings.billing', 'action' => 'delete'],

            // Custom Fields (Settings)
            ['name' => 'settings.custom_fields.access', 'display_name' => 'Custom Fields', 'module' => 'settings.custom_fields', 'action' => 'access'],
            ['name' => 'settings.custom_fields.add', 'display_name' => 'Create Custom Field', 'module' => 'settings.custom_fields', 'action' => 'add'],
            ['name' => 'settings.custom_fields.edit', 'display_name' => 'Edit Custom Field', 'module' => 'settings.custom_fields', 'action' => 'edit'],
            ['name' => 'settings.custom_fields.view', 'display_name' => 'View Custom Fields', 'module' => 'settings.custom_fields', 'action' => 'view'],
            ['name' => 'settings.custom_fields.delete', 'display_name' => 'Delete Custom Field', 'module' => 'settings.custom_fields', 'action' => 'delete'],

            // Sequence
            ['name' => 'automation.sequence.access', 'display_name' => 'Sequence', 'module' => 'automation.sequence', 'action' => 'access'],
            ['name' => 'automation.sequence.add', 'display_name' => 'Create Sequence', 'module' => 'automation.sequence', 'action' => 'add'],
            ['name' => 'automation.sequence.edit', 'display_name' => 'Edit Sequence', 'module' => 'automation.sequence', 'action' => 'edit'],
            ['name' => 'automation.sequence.view', 'display_name' => 'View Sequence', 'module' => 'automation.sequence', 'action' => 'view'],
            ['name' => 'automation.sequence.delete', 'display_name' => 'Delete Sequence', 'module' => 'automation.sequence', 'action' => 'delete'],

            // Email Templates
            ['name' => 'automation.email_templates.access', 'display_name' => 'Email Template', 'module' => 'automation.email_templates', 'action' => 'access'],
            ['name' => 'automation.email_templates.add', 'display_name' => 'Create Email Template', 'module' => 'automation.email_templates', 'action' => 'add'],
            ['name' => 'automation.email_templates.edit', 'display_name' => 'Edit Email Template', 'module' => 'automation.email_templates', 'action' => 'edit'],
            ['name' => 'automation.email_templates.view', 'display_name' => 'View Email Template', 'module' => 'automation.email_templates', 'action' => 'view'],
            ['name' => 'automation.email_templates.delete', 'display_name' => 'Delete Email Template', 'module' => 'automation.email_templates', 'action' => 'delete'],

            // Reports
            ['name' => 'reports.lead_conversion.access', 'display_name' => 'Lead Conversion Report', 'module' => 'reports.lead_conversion', 'action' => 'access'],
            ['name' => 'reports.lead_conversion.view', 'display_name' => 'Lead Conversion Report View', 'module' => 'reports.lead_conversion', 'action' => 'view'],

            ['name' => 'reports.sales_month.access', 'display_name' => 'Sales Month Report', 'module' => 'reports.sales_month', 'action' => 'access'],
            ['name' => 'reports.sales_month.view', 'display_name' => 'Sales Month Report View', 'module' => 'reports.sales_month', 'action' => 'view'],

            ['name' => 'reports.lost_deals.access', 'display_name' => 'Lost Deals Report', 'module' => 'reports.lost_deals', 'action' => 'access'],
            ['name' => 'reports.lost_deals.view', 'display_name' => 'Lost Deals Report View', 'module' => 'reports.lost_deals', 'action' => 'view'],

            ['name' => 'reports.opportunity_conversion.access', 'display_name' => 'Contact to Opportunity Conversion Report', 'module' => 'reports.opportunity_conversion', 'action' => 'access'],
            ['name' => 'reports.opportunity_conversion.view', 'display_name' => 'Contact to Opportunity Conversion Report View', 'module' => 'reports.opportunity_conversion', 'action' => 'view'],

            // Products
            ['name' => 'products.access', 'display_name' => 'Products', 'module' => 'products', 'action' => 'access'],
            ['name' => 'products.add', 'display_name' => 'Create Product', 'module' => 'products', 'action' => 'add'],
            ['name' => 'products.edit', 'display_name' => 'Edit Product', 'module' => 'products', 'action' => 'edit'],
            ['name' => 'products.view', 'display_name' => 'View Product', 'module' => 'products', 'action' => 'view'],
            ['name' => 'products.delete', 'display_name' => 'Delete Product', 'module' => 'products', 'action' => 'delete'],

            // Route Planner
            ['name' => 'route_planner.access', 'display_name' => 'Route Planner', 'module' => 'route_planner', 'action' => 'access'],
            ['name' => 'route_planner.view', 'display_name' => 'View Route Planner', 'module' => 'route_planner', 'action' => 'view'],
        ];

        // -----------------------------------------------------
        // INSERT ONLY NEW PERMISSIONS
        // -----------------------------------------------------
        foreach ($permissions as $permission) {
            Permission::firstOrCreate($permission);
        }

        // -----------------------------------------------------
        // UPDATE settings.sites → sites
        // -----------------------------------------------------
        Permission::where('module', 'sites')
            ->update([
                'module' => 'sites',
                'name'   => DB::raw("REPLACE(name, 'settings.sites.', 'sites.')")
            ]);

        // -----------------------------------------------------
        // LOAD ONLY THESE PERMISSIONS
        // -----------------------------------------------------
        $permissionNames = array_column($permissions, 'name');
        $allPermissions = Permission::whereIn('name', $permissionNames)->get();

        // -----------------------------------------------------
        // CREATE ROLES (NO DELETE)
        // -----------------------------------------------------
        $roles = [
            'super_admin'  => 'Super Admin',
            'general_user' => 'General User',
            'administrator' => 'Administrator',
        ];

        foreach ($roles as $slug => $name) {
            $role = Role::firstOrCreate(['slug' => $slug], ['name' => $name]);
            $role->is_protected = true;
            $role->save();
        }

        // -----------------------------------------------------
        // SUPER ADMIN → ADD NEW PERMISSIONS (NO DELETE)
        // -----------------------------------------------------
        $superAdminRole = Role::where('slug', 'super_admin')->first();
        $superAdminRole->permissions()->syncWithoutDetaching($allPermissions->pluck('id'));

        // -----------------------------------------------------
        // EXCLUDED MODULES
        // -----------------------------------------------------
        $homeBuilderModules = [
            'home_builders.community',
            'home_builders.home_designs',
            'home_builders.model_homes',
            'home_builders.qmi_brochure',
            'home_builders.settings',
        ];

        // -----------------------------------------------------
        // ADMIN → ADD PERMISSIONS (NO DELETE)
        // -----------------------------------------------------
        $adminPermissions = $allPermissions
            ->whereNotIn('module', $homeBuilderModules)
            ->pluck('id')
            ->toArray();

        $adminRole = Role::where('slug', 'administrator')->first();
        $adminRole->permissions()->syncWithoutDetaching($adminPermissions);

        // -----------------------------------------------------
        // GENERAL USER → ADD PERMISSIONS (NO DELETE)
        // -----------------------------------------------------
        $generalUserPermissions = $allPermissions
            ->whereNotIn('module', array_merge(['employees'], $homeBuilderModules))
            ->pluck('id')
            ->toArray();

        $generalUser = Role::where('slug', 'general_user')->first();
        $generalUser->permissions()->syncWithoutDetaching($generalUserPermissions);

        $this->command->info('Permissions and roles seeded successfully (no deletions).');
    }
}
