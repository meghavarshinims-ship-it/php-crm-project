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
        // Disable foreign key checks to safely delete
        // DB::statement('SET FOREIGN_KEY_CHECKS=0;');

        // // Clear existing pivot table and permissions
        // DB::table('role_permissions')->delete();
        // Permission::query()->delete();
        // Role::query()->delete();

        // // Re-enable foreign key checks
        // DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        // Define permissions (one per module)
        $permissions = [

            ['name' => 'settings.phone.access', 'display_name' => 'Phone Settings Access', 'module' => 'settings.phone', 'action' => 'access'],
            ['name' => 'settings.phone.add', 'display_name' => 'Create Phone Setting', 'module' => 'settings.phone', 'action' => 'add'],
            ['name' => 'settings.phone.view', 'display_name' => 'View Phone Setting', 'module' => 'settings.phone', 'action' => 'view'],
            ['name' => 'settings.phone.delete', 'display_name' => 'Delete Phone Setting', 'module' => 'settings.phone', 'action' => 'delete'],

            ['name' => 'settings.billing.access', 'display_name' => 'Billing Settings Access', 'module' => 'settings.billing', 'action' => 'access'],
            ['name' => 'settings.billing.add', 'display_name' => 'Create Billing Setting', 'module' => 'settings.billing', 'action' => 'add'],
            ['name' => 'settings.billing.edit', 'display_name' => 'Edit Billing Setting', 'module' => 'settings.billing', 'action' => 'edit'],
            ['name' => 'settings.billing.view', 'display_name' => 'View Billing Setting', 'module' => 'settings.billing', 'action' => 'view'],
            ['name' => 'settings.billing.delete', 'display_name' => 'Delete Billing Setting', 'module' => 'settings.billing', 'action' => 'delete'],


            ['name' => 'automation.sequence.access', 'display_name' => 'Sequence Access', 'module' => 'automation.sequence', 'action' => 'access'],
            ['name' => 'automation.sequence.add', 'display_name' => 'Create Sequence', 'module' => 'automation.sequence', 'action' => 'add'],
            ['name' => 'automation.sequence.edit', 'display_name' => 'Edit Sequence', 'module' => 'automation.sequence', 'action' => 'edit'],
            ['name' => 'automation.sequence.view', 'display_name' => 'View Sequence', 'module' => 'automation.sequence', 'action' => 'view'],
            ['name' => 'automation.sequence.delete', 'display_name' => 'Delete Sequence', 'module' => 'automation.sequence', 'action' => 'delete'],

            ['name' => 'automation.email_templates.access', 'display_name' => 'Email Template Access', 'module' => 'automation.email_templates', 'action' => 'access'],
            ['name' => 'automation.email_templates.add', 'display_name' => 'Create Email Template', 'module' => 'automation.email_templates', 'action' => 'add'],
            ['name' => 'automation.email_templates.edit', 'display_name' => 'Edit Email Template', 'module' => 'automation.email_templates', 'action' => 'edit'],
            ['name' => 'automation.email_templates.view', 'display_name' => 'View Email Template', 'module' => 'automation.email_templates', 'action' => 'view'],
            ['name' => 'automation.email_templates.delete', 'display_name' => 'Delete Email Template', 'module' => 'automation.email_templates', 'action' => 'delete'],

            ['name' => 'reports.lead_conversion.access', 'display_name' => 'Lead Conversion Report Access', 'module' => 'reports.lead_conversion', 'action' => 'access'],
            ['name' => 'reports.lead_conversion.view', 'display_name' => 'Lead Conversion Report View', 'module' => 'reports.lead_conversion', 'action' => 'view'],

            ['name' => 'reports.sales_month.access', 'display_name' => 'Sales Month Report Access', 'module' => 'reports.sales_month', 'action' => 'access'],
            ['name' => 'reports.sales_month.view', 'display_name' => 'Sales Month Report View', 'module' => 'reports.sales_month', 'action' => 'view'],

            ['name' => 'reports.lost_deals.access', 'display_name' => 'Lost Deals Report Access', 'module' => 'reports.lost_deals', 'action' => 'access'],
            ['name' => 'reports.lost_deals.view', 'display_name' => 'Lost Deals Report View', 'module' => 'reports.lost_deals', 'action' => 'view'],

            ['name' => 'reports.opportunity_conversion.access', 'display_name' => 'Contact to Opportunity Conversion Report Access', 'module' => 'reports.opportunity_conversion', 'action' => 'access'],
            ['name' => 'reports.opportunity_conversion.view', 'display_name' => 'Contact to Opportunity Conversion Report View', 'module' => 'reports.opportunity_conversion', 'action' => 'view'],

            ['name' => 'products.access', 'display_name' => 'Products Access', 'module' => 'products', 'action' => 'access'],
            ['name' => 'products.add', 'display_name' => 'Create Product', 'module' => 'products', 'action' => 'add'],
            ['name' => 'products.edit', 'display_name' => 'Edit Product', 'module' => 'products', 'action' => 'edit'],
            ['name' => 'products.view', 'display_name' => 'View Product', 'module' => 'products', 'action' => 'view'],
            ['name' => 'products.delete', 'display_name' => 'Delete Product', 'module' => 'products', 'action' => 'delete'],

            ['name' => 'assets.access', 'display_name' => 'Assets Access', 'module' => 'assets', 'action' => 'access'],
            ['name' => 'assets.add', 'display_name' => 'Create Asset', 'module' => 'assets', 'action' => 'add'],
            ['name' => 'assets.edit', 'display_name' => 'Edit Asset', 'module' => 'assets', 'action' => 'edit'],
            ['name' => 'assets.view', 'display_name' => 'View Asset', 'module' => 'assets', 'action' => 'view'],
            ['name' => 'assets.delete', 'display_name' => 'Delete Asset', 'module' => 'assets', 'action' => 'delete'],

        ];

        // Insert permissions
        foreach ($permissions as $permission) {
            Permission::firstOrCreate($permission);
        }
        Permission::where('module', 'settings.sites')
        ->update([
            'module' => 'sites',
            'name'   => DB::raw("REPLACE(name, 'settings.sites.', 'sites.')")
        ]);

        // $allPermissions = Permission::all();

        // $roles = [
        //     'super_admin' => 'Super Admin',
        //     'general_user'    => 'General User',
        //     'administrator' => 'Administrator',
        // ];

        // foreach ($roles as $slug => $name) {
        //     $role = Role::firstOrCreate(
        //         ['slug' => $slug],
        //         ['name' => $name]
        //     );

        //     // Protect all roles
        //     $role->is_protected = true;
        //     $role->save();
        // }

        // // Assign all permissions to Super Admin
        // $superAdminRole = Role::where('slug', 'super_admin')->first();
        // $superAdminRole->permissions()->sync($allPermissions->pluck('id'));
        // // Define the Home Builder modules
        // $homeBuilderModules = [
        //     'home_builders.community',
        //     'home_builders.home_designs',
        //     'home_builders.model_homes',
        //     'home_builders.qmi_brochure',
        //     'home_builders.settings',
        // ];
        // // $adminPermissions = $allPermissions->whereNotIn('module', ['settings'])->pluck('id');
        // $adminPermissions = $allPermissions
        //     ->whereNotIn('module', $homeBuilderModules)
        //     ->pluck('id')
        //     ->toArray();
        // $adminRole = Role::where('slug', 'administrator')->first();
        // $adminRole->permissions()->sync($adminPermissions);

        // $employeePermissions = $allPermissions
        //     ->whereNotIn('module', array_merge(['employees'], $homeBuilderModules))
        //     ->pluck('id')
        //     ->toArray();
        // foreach (['general_user'] as $slug) {
        //     $role = Role::where('slug', $slug)->first();
        //     $role->permissions()->sync($employeePermissions);
        // }



        $this->command->info('Permissions and roles seeded successfully.');
    }
}
