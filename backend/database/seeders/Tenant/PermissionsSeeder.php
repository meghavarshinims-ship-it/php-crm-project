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

        DB::table('role_permissions')->truncate();
        Permission::query()->truncate();
        Role::query()->truncate();

        // Re-enable foreign key checks
        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        // Define permissions (one per module)
        $permissions = [

            //dashboard
            ['name' => 'dashboard.access', 'display_name' => 'Dashboard', 'module' => 'dashboard', 'action' => 'access'],
            ['name' => 'dashboard.add', 'display_name' => 'Create Dashboard', 'module' => 'dashboard', 'action' => 'add'],
            ['name' => 'dashboard.edit', 'display_name' => 'Edit Dashboard', 'module' => 'dashboard', 'action' => 'edit'],
            ['name' => 'dashboard.view', 'display_name' => 'View Dashboard', 'module' => 'dashboard', 'action' => 'view'],
            ['name' => 'dashboard.delete', 'display_name' => 'Delete Dashboard', 'module' => 'dashboard', 'action' => 'delete'],

            //contacts
            ['name' => 'contacts.access', 'display_name' => 'Contacts', 'module' => 'contacts', 'action' => 'access'],
            ['name' => 'contacts.add', 'display_name' => 'Create Contacts', 'module' => 'contacts', 'action' => 'add'],
            ['name' => 'contacts.edit', 'display_name' => 'Edit Contacts', 'module' => 'contacts', 'action' => 'edit'],
            ['name' => 'contacts.view', 'display_name' => 'View Contacts', 'module' => 'contacts', 'action' => 'view'],
            ['name' => 'contacts.delete', 'display_name' => 'Delete Contacts', 'module' => 'contacts', 'action' => 'delete'],

            //opportunities
            ['name' => 'opportunities.access', 'display_name' => 'Opportunities', 'module' => 'opportunities', 'action' => 'access'],
            ['name' => 'opportunities.add', 'display_name' => 'Create Opportunities', 'module' => 'opportunities', 'action' => 'add'],
            ['name' => 'opportunities.edit', 'display_name' => 'Edit Opportunities', 'module' => 'opportunities', 'action' => 'edit'],
            ['name' => 'opportunities.view', 'display_name' => 'View Opportunities', 'module' => 'opportunities', 'action' => 'view'],
            ['name' => 'opportunities.delete', 'display_name' => 'Delete Opportunities', 'module' => 'opportunities', 'action' => 'delete'],

            //pipeline
            ['name' => 'pipeline.access', 'display_name' => 'Pipeline', 'module' => 'pipeline', 'action' => 'access'],
            ['name' => 'pipeline.add', 'display_name' => 'Create Pipeline', 'module' => 'pipeline', 'action' => 'add'],
            ['name' => 'pipeline.edit', 'display_name' => 'Edit Pipeline', 'module' => 'pipeline', 'action' => 'edit'],
            ['name' => 'pipeline.view', 'display_name' => 'View Pipeline', 'module' => 'pipeline', 'action' => 'view'],
            ['name' => 'pipeline.delete', 'display_name' => 'Delete Pipeline', 'module' => 'pipeline', 'action' => 'delete'],

            //calendar
            ['name' => 'calendar.access', 'display_name' => 'Calendar', 'module' => 'calendar', 'action' => 'access'],
            ['name' => 'calendar.add', 'display_name' => 'Create Calendar', 'module' => 'calendar', 'action' => 'add'],
            ['name' => 'calendar.edit', 'display_name' => 'Edit Calendar', 'module' => 'calendar', 'action' => 'edit'],
            ['name' => 'calendar.delete', 'display_name' => 'Delete Calendar', 'module' => 'calendar', 'action' => 'delete'],
            ['name' => 'calendar.view', 'display_name' => 'view Calendar', 'module' => 'calendar', 'action' => 'view'],

            //media storage
            ['name' => 'media_storage.access', 'display_name' => 'Media Storage', 'module' => 'media_storage', 'action' => 'access'],
            ['name' => 'media_storage.add', 'display_name' => 'Create Media Storage', 'module' => 'media_storage', 'action' => 'add'],
            ['name' => 'media_storage.edit', 'display_name' => 'Edit Media Storage', 'module' => 'media_storage', 'action' => 'edit'],
            ['name' => 'media_storage.view', 'display_name' => 'View Media Storage', 'module' => 'media_storage', 'action' => 'view'],
            ['name' => 'media_storage.delete', 'display_name' => 'Delete Media Storage', 'module' => 'media_storage', 'action' => 'delete'],


            //Employee
            ['name' => 'employees.access', 'display_name' => 'Employees', 'module' => 'employees', 'action' => 'access'],
            ['name' => 'employees.add', 'display_name' => 'Create Employees', 'module' => 'employees', 'action' => 'add'],
            ['name' => 'employees.edit', 'display_name' => 'Edit Employees', 'module' => 'employees', 'action' => 'edit'],
            ['name' => 'employees.view', 'display_name' => 'View Employees', 'module' => 'employees', 'action' => 'view'],
            ['name' => 'employees.delete', 'display_name' => 'Delete Employees', 'module' => 'employees', 'action' => 'delete'],



            //Survey
            ['name' => 'survey.access', 'display_name' => 'Survey', 'module' => 'survey', 'action' => 'access'],
            ['name' => 'survey.add', 'display_name' => 'Create Survey', 'module' => 'survey', 'action' => 'add'],
            ['name' => 'survey.edit', 'display_name' => 'Edit Survey', 'module' => 'survey', 'action' => 'edit'],
            ['name' => 'survey.view', 'display_name' => 'View Survey', 'module' => 'survey', 'action' => 'view'],
            ['name' => 'survey.delete', 'display_name' => 'Delete Survey', 'module' => 'survey', 'action' => 'delete'],

            //Email
            ['name' => 'email.access', 'display_name' => 'Email', 'module' => 'email', 'action' => 'access'],
            ['name' => 'email.add', 'display_name' => 'Create Email', 'module' => 'email', 'action' => 'add'],
            ['name' => 'email.edit', 'display_name' => 'Edit Email', 'module' => 'email', 'action' => 'edit'],
            ['name' => 'email.view', 'display_name' => 'View Email', 'module' => 'email', 'action' => 'view'],
            ['name' => 'email.delete', 'display_name' => 'Delete Email', 'module' => 'email', 'action' => 'delete'],

            //Tickets
            ['name' => 'help.bug_reporting.access', 'display_name' => 'Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'access'],
            ['name' => 'help.bug_reporting.add', 'display_name' => 'Create Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'add'],
            ['name' => 'help.bug_reporting.edit', 'display_name' => 'Edit Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'edit'],
            ['name' => 'help.bug_reporting.view', 'display_name' => 'View Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'view'],
            ['name' => 'help.bug_reporting.delete', 'display_name' => 'Delete Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'delete'],


            //Home Builder

            ['name' => 'home_builders.community.access', 'display_name' => 'Community', 'module' => 'home_builders.community', 'action' => 'access'],
            ['name' => 'home_builders.community.add', 'display_name' => 'Create Community', 'module' => 'home_builders.community', 'action' => 'add'],
            ['name' => 'home_builders.community.edit', 'display_name' => 'Edit Community', 'module' => 'home_builders.community', 'action' => 'edit'],
            ['name' => 'home_builders.community.view', 'display_name' => 'View Community', 'module' => 'home_builders.community', 'action' => 'view'],
            ['name' => 'home_builders.community.delete', 'display_name' => 'Delete Community', 'module' => 'home_builders.community', 'action' => 'delete'],

            ['name' => 'home_builders.home_designs.access', 'display_name' => 'Home Designs', 'module' => 'home_builders.home_designs', 'action' => 'access'],
            ['name' => 'home_builders.home_designs.add', 'display_name' => 'Create Home Designs', 'module' => 'home_builders.home_designs', 'action' => 'add'],
            ['name' => 'home_builders.home_designs.edit', 'display_name' => 'Edit Home Designs', 'module' => 'home_builders.home_designs', 'action' => 'edit'],
            ['name' => 'home_builders.home_designs.view', 'display_name' => 'View Home Designs', 'module' => 'home_builders.home_designs', 'action' => 'view'],
            ['name' => 'home_builders.home_designs.delete', 'display_name' => 'Delete Home Designs', 'module' => 'home_builders.home_designs', 'action' => 'delete'],

            ['name' => 'home_builders.model_homes.access', 'display_name' => 'Model Homes', 'module' => 'home_builders.model_homes', 'action' => 'access'],
            ['name' => 'home_builders.model_homes.add', 'display_name' => 'Create Model Homes', 'module' => 'home_builders.model_homes', 'action' => 'add'],
            ['name' => 'home_builders.model_homes.edit', 'display_name' => 'Edit Model Homes', 'module' => 'home_builders.model_homes', 'action' => 'edit'],
            ['name' => 'home_builders.model_homes.view', 'display_name' => 'View Model Homes', 'module' => 'home_builders.model_homes', 'action' => 'view'],
            ['name' => 'home_builders.model_homes.delete', 'display_name' => 'Delete Model Homes', 'module' => 'home_builders.model_homes', 'action' => 'delete'],

            ['name' => 'home_builders.qmi_brochure.access', 'display_name' => 'QMI Brochure', 'module' => 'home_builders.qmi_brochure', 'action' => 'access'],
            ['name' => 'home_builders.qmi_brochure.add', 'display_name' => 'QMI Brochure', 'module' => 'home_builders.qmi_brochure', 'action' => 'add'],
            ['name' => 'home_builders.qmi_brochure.edit', 'display_name' => 'QMI Brochure', 'module' => 'home_builders.qmi_brochure', 'action' => 'edit'],
            ['name' => 'home_builders.qmi_brochure.view', 'display_name' => 'QMI Brochure', 'module' => 'home_builders.qmi_brochure', 'action' => 'view'],
            ['name' => 'home_builders.qmi_brochure.delete', 'display_name' => 'QMI Brochure', 'module' => 'home_builders.qmi_brochure', 'action' => 'delete'],

            ['name' => 'home_builders.settings.access', 'display_name' => 'Home Builder Settings', 'module' => 'home_builders.settings', 'action' => 'access'],
            ['name' => 'home_builders.settings.add', 'display_name' => 'Create Home Builder Settings', 'module' => 'home_builders.settings', 'action' => 'add'],
            ['name' => 'home_builders.settings.edit', 'display_name' => 'Edit Home Builder Settings', 'module' => 'home_builders.settings', 'action' => 'edit'],
            ['name' => 'home_builders.settings.view', 'display_name' => 'View Home Builder Settings', 'module' => 'home_builders.settings', 'action' => 'view'],
            ['name' => 'home_builders.settings.delete', 'display_name' => 'Delete Home Builder Settings', 'module' => 'home_builders.settings', 'action' => 'delete'],

            //settings

            ['name' => 'settings.business_profile.access', 'display_name' => 'Company Setup', 'module' => 'settings.business_profile', 'action' => 'access'],
            ['name' => 'settings.business_profile.add', 'display_name' => 'Create Company Setup', 'module' => 'settings.business_profile', 'action' => 'add'],
            ['name' => 'settings.business_profile.edit', 'display_name' => 'Edit Company Setup', 'module' => 'settings.business_profile', 'action' => 'edit'],
            ['name' => 'settings.business_profile.view', 'display_name' => 'View Company Setup', 'module' => 'settings.business_profile', 'action' => 'view'],
            ['name' => 'settings.business_profile.delete', 'display_name' => 'Delete Company Setup', 'module' => 'settings.business_profile', 'action' => 'delete'],

            ['name' => 'settings.user_role.access', 'display_name' => 'User Role', 'module' => 'settings.user_role', 'action' => 'access'],
            ['name' => 'settings.user_role.add', 'display_name' => 'Create User Role', 'module' => 'settings.user_role', 'action' => 'add'],
            ['name' => 'settings.user_role.edit', 'display_name' => 'Edit User Role', 'module' => 'settings.user_role', 'action' => 'edit'],
            ['name' => 'settings.user_role.view', 'display_name' => 'View User Role', 'module' => 'settings.user_role', 'action' => 'view'],
            ['name' => 'settings.user_role.delete', 'display_name' => 'Delete User Role', 'module' => 'settings.user_role', 'action' => 'delete'],

            ['name' => 'settings.software_integration.access', 'display_name' => 'Integration', 'module' => 'settings.software_integration', 'action' => 'access'],
            ['name' => 'settings.software_integration.add', 'display_name' => 'Add Integration', 'module' => 'settings.software_integration', 'action' => 'add'],
            ['name' => 'settings.software_integration.edit', 'display_name' => 'Edit Integration', 'module' => 'settings.software_integration', 'action' => 'edit'],
            ['name' => 'settings.software_integration.view', 'display_name' => 'View Integration', 'module' => 'settings.software_integration', 'action' => 'view'],
            ['name' => 'settings.software_integration.delete', 'display_name' => 'Delete Integration', 'module' => 'settings.software_integration', 'action' => 'delete'],

            
            ['name' => 'settings.whatsapp_setup.access', 'display_name' => 'WhatsApp Setup', 'module' => 'settings.whatsapp_setup', 'action' => 'access'],
            ['name' => 'settings.whatsapp_setup.add', 'display_name' => 'Create WhatsApp Setup', 'module' => 'settings.whatsapp_setup', 'action' => 'add'],
            ['name' => 'settings.whatsapp_setup.edit', 'display_name' => 'Edit WhatsApp Setup', 'module' => 'settings.whatsapp_setup', 'action' => 'edit'],
            ['name' => 'settings.whatsapp_setup.view', 'display_name' => 'View WhatsApp Setup', 'module' => 'settings.whatsapp_setup', 'action' => 'view'],
            ['name' => 'settings.whatsapp_setup.delete', 'display_name' => 'Delete WhatsApp Setup', 'module' => 'settings.whatsapp_setup', 'action' => 'delete'],

            ['name' => 'settings.calendar_master.access', 'display_name' => 'Calendar Master', 'module' => 'settings.calendar_master', 'action' => 'access'],
            ['name' => 'settings.calendar_master.add', 'display_name' => 'Create Calendar Master', 'module' => 'settings.calendar_master', 'action' => 'add'],
            ['name' => 'settings.calendar_master.edit', 'display_name' => 'Edit Calendar Master', 'module' => 'settings.calendar_master', 'action' => 'edit'],
            ['name' => 'settings.calendar_master.view', 'display_name' => 'View Calendar Master', 'module' => 'settings.calendar_master', 'action' => 'view'],
            ['name' => 'settings.calendar_master.delete', 'display_name' => 'Delete Calendar Master', 'module' => 'settings.calendar_master', 'action' => 'delete'],


            //newly added settings permissions
            ['name' => 'settings.phone.access', 'display_name' => 'Phone Settings', 'module' => 'settings.phone', 'action' => 'access'],
            ['name' => 'settings.phone.add', 'display_name' => 'Create Phone Setting', 'module' => 'settings.phone', 'action' => 'add'],
            ['name' => 'settings.phone.view', 'display_name' => 'View Phone Setting', 'module' => 'settings.phone', 'action' => 'view'],
            ['name' => 'settings.phone.delete', 'display_name' => 'Delete Phone Setting', 'module' => 'settings.phone', 'action' => 'delete'],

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


            ['name' => 'automation.sequence.access', 'display_name' => 'Sequence', 'module' => 'automation.sequence', 'action' => 'access'],
            ['name' => 'automation.sequence.add', 'display_name' => 'Create Sequence', 'module' => 'automation.sequence', 'action' => 'add'],
            ['name' => 'automation.sequence.edit', 'display_name' => 'Edit Sequence', 'module' => 'automation.sequence', 'action' => 'edit'],
            ['name' => 'automation.sequence.view', 'display_name' => 'View Sequence', 'module' => 'automation.sequence', 'action' => 'view'],
            ['name' => 'automation.sequence.delete', 'display_name' => 'Delete Sequence', 'module' => 'automation.sequence', 'action' => 'delete'],

            ['name' => 'automation.email_templates.access', 'display_name' => 'Email Template', 'module' => 'automation.email_templates', 'action' => 'access'],
            ['name' => 'automation.email_templates.add', 'display_name' => 'Create Email Template', 'module' => 'automation.email_templates', 'action' => 'add'],
            ['name' => 'automation.email_templates.edit', 'display_name' => 'Edit Email Template', 'module' => 'automation.email_templates', 'action' => 'edit'],
            ['name' => 'automation.email_templates.view', 'display_name' => 'View Email Template', 'module' => 'automation.email_templates', 'action' => 'view'],
            ['name' => 'automation.email_templates.delete', 'display_name' => 'Delete Email Template', 'module' => 'automation.email_templates', 'action' => 'delete'],

            ['name' => 'reports.lead_conversion.access', 'display_name' => 'Lead Conversion Report', 'module' => 'reports.lead_conversion', 'action' => 'access'],
            ['name' => 'reports.lead_conversion.view', 'display_name' => 'Lead Conversion Report View', 'module' => 'reports.lead_conversion', 'action' => 'view'],

            ['name' => 'reports.sales_month.access', 'display_name' => 'Sales Month Report', 'module' => 'reports.sales_month', 'action' => 'access'],
            ['name' => 'reports.sales_month.view', 'display_name' => 'Sales Month Report View', 'module' => 'reports.sales_month', 'action' => 'view'],

            ['name' => 'reports.lost_deals.access', 'display_name' => 'Lost Deals Report', 'module' => 'reports.lost_deals', 'action' => 'access'],
            ['name' => 'reports.lost_deals.view', 'display_name' => 'Lost Deals Report View', 'module' => 'reports.lost_deals', 'action' => 'view'],

            ['name' => 'reports.opportunity_conversion.access', 'display_name' => 'Contact to Opportunity Conversion Report', 'module' => 'reports.opportunity_conversion', 'action' => 'access'],
            ['name' => 'reports.opportunity_conversion.view', 'display_name' => 'Contact to Opportunity Conversion Report View', 'module' => 'reports.opportunity_conversion', 'action' => 'view'],

            // ['name' => 'products.access', 'display_name' => 'Products', 'module' => 'products', 'action' => 'access'],
            // ['name' => 'products.add', 'display_name' => 'Create Product', 'module' => 'products', 'action' => 'add'],
            // ['name' => 'products.edit', 'display_name' => 'Edit Product', 'module' => 'products', 'action' => 'edit'],
            // ['name' => 'products.view', 'display_name' => 'View Product', 'module' => 'products', 'action' => 'view'],
            // ['name' => 'products.delete', 'display_name' => 'Delete Product', 'module' => 'products', 'action' => 'delete'],           

            // Route Planner
            ['name' => 'route_planner.access', 'display_name' => 'Route Planner', 'module' => 'route_planner', 'action' => 'access'],
            ['name' => 'route_planner.view', 'display_name' => 'View Route Planner', 'module' => 'route_planner', 'action' => 'view'],

            ['name' => 'sites.access', 'display_name' => 'Sites', 'module' => 'sites', 'action' => 'access'],
            ['name' => 'sites.add', 'display_name' => 'Create Sites', 'module' => 'sites', 'action' => 'add'],
            ['name' => 'sites.edit', 'display_name' => 'Edit Sites', 'module' => 'sites', 'action' => 'edit'],
            ['name' => 'sites.view', 'display_name' => 'View Sites', 'module' => 'sites', 'action' => 'view'],
            ['name' => 'sites.delete', 'display_name' => 'Delete Sites', 'module' => 'sites', 'action' => 'delete'],

        ];

        // Insert permissions
        foreach ($permissions as $permission) {
            Permission::firstOrCreate($permission);
        }

        $allPermissions = Permission::all();

        $roles = [
            'super_admin' => 'Super Admin',
            'general_user'    => 'General User',
            'administrator' => 'Administrator',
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
        // Define the Home Builder modules
        $homeBuilderModules = [
            'home_builders.community',
            'home_builders.home_designs',
            'home_builders.model_homes',
            'home_builders.qmi_brochure',
            'home_builders.settings',
        ];
        // $adminPermissions = $allPermissions->whereNotIn('module', ['settings'])->pluck('id');
        $adminPermissions = $allPermissions
            ->whereNotIn('module', $homeBuilderModules)
            ->pluck('id')
            ->toArray();
        $adminRole = Role::where('slug', 'administrator')->first();
        $adminRole->permissions()->sync($adminPermissions);

        $employeePermissions = $allPermissions
            ->whereNotIn('module', array_merge(['employees'], $homeBuilderModules))
            ->pluck('id')
            ->toArray();
        foreach (['general_user'] as $slug) {
            $role = Role::where('slug', $slug)->first();
            $role->permissions()->sync($employeePermissions);
        }



        $this->command->info('Permissions and roles seeded successfully.');
    }
}
