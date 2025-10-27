<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\Tenant\Permission;
use App\Models\Tenant\Role;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Wrap everything in a transaction for safety
        DB::transaction(function () {
            $permissions = [
                ['name' => 'help.bug_reporting.access', 'display_name' => 'Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'access'],
                ['name' => 'help.bug_reporting.add', 'display_name' => 'Create Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'add'],
                ['name' => 'help.bug_reporting.edit', 'display_name' => 'Edit Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'edit'],
                ['name' => 'help.bug_reporting.view', 'display_name' => 'View Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'view'],
                ['name' => 'help.bug_reporting.delete', 'display_name' => 'Delete Bug Reporting', 'module' => 'help.bug_reporting', 'action' => 'delete'],

            ];

            $roleSlugs = ['super_admin', 'administrator', 'general_user'];

            foreach ($permissions as $permData) {
                // Check if permission already exists
                $permission = Permission::where('name', $permData['name'])->first();

                // Create missing permission
                if (!$permission) {
                    $permission = Permission::create($permData);
                    //echo "✅ Created permission: {$permData['name']}\n";
                } else {
                   // echo "⚙️ Permission already exists: {$permData['name']}\n";
                }

                // Assign to each role
                foreach ($roleSlugs as $slug) {
                    $role = Role::where('slug', $slug)->first();

                    if ($role) {
                        // Check if already attached
                        $exists = $role->permissions()->where('permissions.id', $permission->id)->exists();
                        if (!$exists) {
                            $role->permissions()->attach($permission->id);
                           // echo "🔗 Assigned '{$permData['name']}' to '{$slug}' role\n";
                        } else {
                           // echo "➡️ '{$permData['name']}' already assigned to '{$slug}'\n";
                        }
                    } else {
                       // echo "⚠️ Role '{$slug}' not found\n";
                    }
                }
            }
        });
    }

    public function down(): void
    {
        // Optionally remove only these permissions
        $permissionNames = [
            'tickets.access',
            'tickets.add',
            'tickets.edit',
            'tickets.view',
            'tickets.delete',
        ];

        Permission::whereIn('name', $permissionNames)->delete();
    }
};
