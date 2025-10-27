<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\Tenant\Permission;
use App\Models\Tenant\Role;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // $permissions = [
        //     ['name' => 'tickets.access', 'display_name' => 'Tickets', 'module' => 'tickets', 'action' => 'access'],
        //     ['name' => 'tickets.add', 'display_name' => 'Create Tickets', 'module' => 'tickets', 'action' => 'add'],
        //     ['name' => 'tickets.edit', 'display_name' => 'Edit Tickets', 'module' => 'tickets', 'action' => 'edit'],
        //     ['name' => 'tickets.view', 'display_name' => 'View Tickets', 'module' => 'tickets', 'action' => 'view'],
        //     ['name' => 'tickets.delete', 'display_name' => 'Delete Tickets', 'module' => 'tickets', 'action' => 'delete'],
        // ];

        // // Create or update permissions
        // $permissionIds = [];
        // foreach ($permissions as $permissionData) {
        //     $permission = Permission::firstOrCreate(
        //         ['name' => $permissionData['name']],
        //         $permissionData
        //     );
        //     $permissionIds[] = $permission->id;
        // }

        // // Ensure roles exist
        // $roles = [
        //     'super_admin'  => 'Super Admin',
        //     'administrator' => 'Administrator',
        //     'general_user' => 'General User',
        // ];

        // foreach ($roles as $slug => $name) {
        //     $role = Role::on('tenant')->firstOrCreate(['slug' => $slug], ['name' => $name]);
        //     $role->is_protected = true;
        //     $role->save();

        //     $role->permissions()->syncWithoutDetaching($permissionIds);
        // }




    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // $permissionNames = [
        //     'tickets.access',
        //     'tickets.add',
        //     'tickets.edit',
        //     'tickets.view',
        //     'tickets.delete',
        // ];

        // // Detach permissions from roles and delete permissions
        // $permissions = Permission::on('tenant')->whereIn('name', $permissionNames)->get();
        // foreach ($permissions as $permission) {
        //     $roles = $permission->roles;
        //     foreach ($roles as $role) {
        //         $role->permissions()->detach($permission->id);
        //     }
        //     $permission->delete();
        // }
    }
};
