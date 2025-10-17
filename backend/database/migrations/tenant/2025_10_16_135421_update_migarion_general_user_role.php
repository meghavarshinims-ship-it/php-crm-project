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
        $permissionNames = [
            'settings.business_profile.access',
            'settings.business_profile.add',
            'settings.business_profile.edit',
            'settings.business_profile.view',
            'settings.business_profile.delete',
            'settings.user_role.access',
            'settings.user_role.add',
            'settings.user_role.edit',
            'settings.user_role.view',
            'settings.user_role.delete',
            'employees.access',
            'employees.add',
            'employees.edit',
            'employees.view',
            'employees.delete'
        ];

        // Fetch the permissions
        $permissions = Permission::whereIn('name', $permissionNames)->get();

        // Get the general_user role
        $generalUserRole = Role::where('slug', 'general_user')->first();

        if ($generalUserRole) {
            // Detach the specified permissions from the general_user role if they exist
            foreach ($permissions as $permission) {
                $generalUserRole->permissions()->detach($permission->id);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
