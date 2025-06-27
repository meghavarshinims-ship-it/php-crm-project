<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoleTableSeeder extends Seeder
{
    public function run($connection = null)
    {
        $roles = [
            [
                'name' => 'Super Administrator',
                'slug' => 'super_admin',
                'description' => 'Full system access',
                'permissions' => json_encode(['*']),
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'name' => 'Employee',
                'slug' => 'employee',
                'description' => 'Employee access',
                'permissions' => json_encode(['*']),
                'created_at' => now(),
                'updated_at' => now()
            ]
        ];

        $db = $connection ? DB::connection($connection) : DB::connection();

        foreach ($roles as $role) {
            $db->table('roles')->updateOrInsert(['slug' => $role['slug']], $role);
        }
    }
}
