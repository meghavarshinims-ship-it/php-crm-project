<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\Permission;
use Illuminate\Support\Facades\DB;

class RemoveProductPermissionsSeeder extends Seeder
{
    /**
     * Run the database seeds to remove product permissions.
     */
    public function run(): void
    {
        $productPermissionIds = Permission::where('module', 'products')->pluck('id')->toArray();

        if (empty($productPermissionIds)) {
            $this->command->info('No product permissions found to remove.');
            return;
        }

        // Remove from role_permissions pivot table
        DB::table('role_permissions')->whereIn('permission_id', $productPermissionIds)->delete();

        // Delete from permissions table
        Permission::where('module', 'products')->delete();

        $this->command->info('Product permissions successfully removed for this tenant.');
    }
}
