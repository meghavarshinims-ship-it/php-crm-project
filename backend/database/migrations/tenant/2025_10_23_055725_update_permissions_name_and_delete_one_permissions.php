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
        $permissionIds = Permission::where('module', 'like', 'home_builders.model_homes')
            ->pluck('id')
            ->toArray();

        if (!empty($permissionIds)) {
                // Delete from pivot table first
                Role::whereIn('slug', ['super_admin', 'administrator', 'general_user'])
                    ->each(function ($role) use ($permissionIds) {
                        $role->permissions()->detach($permissionIds);
                    });
                // DB::table('role_permission')->whereIn('permission_id', $permissionIds)->delete();

                // Then delete permissions themselves
                Permission::whereIn('id', $permissionIds)->delete();
            }


        Permission::where('module', 'home_builders.settings')->where('name', 'home_builders.settings.access')
            ->update([
                'display_name' => 'Builder Options',
            ]);
        Permission::where('module', 'home_builders.settings')->where('name', 'home_builders.settings.add')
            ->update([
                'display_name' => 'Create Builder Options',
            ]);
        Permission::where('module', 'home_builders.settings')->where('name', 'home_builders.settings.edit')
            ->update([
                'display_name' => 'Edit Builder Options',
            ]);
        Permission::where('module', 'home_builders.settings')->where('name', 'home_builders.settings.view')
            ->update([
                'display_name' => 'View Builder Options',
            ]);
        Permission::where('module', 'home_builders.settings')->where('name', 'home_builders.settings.delete')
            ->update([                
                'display_name' => 'Delete Builder Options',
            ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
