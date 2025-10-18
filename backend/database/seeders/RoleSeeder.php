<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $now = Carbon::now();
        
        $roles = [
            [
                'id' => 7,
                'name' => 'Super Admin',
                'slug' => 'super_admin',
                'status' => 'active',
                'description' => null,
                'is_protected' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 8,
                'name' => 'General User',
                'slug' => 'general_user',
                'status' => 'active',
                'description' => null,
                'is_protected' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => 11,
                'name' => 'Administrator',
                'slug' => 'administrator',
                'status' => 'active',
                'description' => null,
                'is_protected' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('roles')->insert($roles);
    }
}