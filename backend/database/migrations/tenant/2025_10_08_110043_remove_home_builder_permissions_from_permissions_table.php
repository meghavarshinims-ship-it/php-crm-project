<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Role;
use App\Models\Tenant\Permission;

return new class extends Migration
{
    public function up(): void
    {
        try {

            $modulesToRemove = [
                'home_builders.community',
                'home_builders.home_designs',
                'home_builders.model_homes',
                'home_builders.qmi_brochure',
            ];

            $permission = Permission::on('tenant')->where('name', 'survey.access')->first();

            if ($permission) {
                $permission->update(['display_name' => 'Survey']);
            }
            $permissionIds = Permission::on('tenant')
                ->whereIn('module', $modulesToRemove)
                ->pluck('id')
                ->toArray();

            if (empty($permissionIds)) {
                DB::connection('tenant')->commit();
                return;
            }

            $excludedRoles = Role::on('tenant')
                ->whereIn('slug', ['sales_agent', 'supervisor'])
                ->pluck('id')
                ->toArray();

            $affectedRoles = Role::on('tenant')
                ->whereNotIn('id', $excludedRoles)
                ->get();

            foreach ($affectedRoles as $role) {
                $role->permissions()->detach($permissionIds);
            }


        } catch (\Exception $e) {
            throw $e;
        }
    }

    public function down(): void
    {
        // This migration is not reversible as we are deleting permissions
        // If needed, you can re-add the permissions manually
        
    }
};