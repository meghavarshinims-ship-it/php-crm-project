<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Role;

return new class extends Migration
{
    public function up(): void
    {
        try {
            // Get the roles to delete
            $rolesToDelete = ['sales_agent', 'supervisor'];

            $roles = Role::on('tenant')
                ->whereIn('slug', $rolesToDelete)
                ->get();

            if ($roles->isEmpty()) {
                return;
            }

            foreach ($roles as $role) {
                // Detach all permissions linked to this role
                $role->permissions()->detach();

                // Delete the role itself
                $role->delete();
            }

        } catch (\Exception $e) {
            throw $e;
        }
    }

    public function down(): void
    {
        // Optional rollback: recreate roles if needed
        try {
            $rolesData = [
                [
                    'name' => 'Sales Agent',
                    'slug' => 'sales_agent',
                    'description' => 'Sales Agent role recreated by rollback',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'name' => 'Supervisor',
                    'slug' => 'supervisor',
                    'description' => 'Supervisor role recreated by rollback',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ];

            DB::connection('tenant')->table('roles')->insert($rolesData);

        } catch (\Exception $e) {
            throw $e;
        }
    }
};
