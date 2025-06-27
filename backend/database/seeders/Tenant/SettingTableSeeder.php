<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SettingTableSeeder extends Seeder
{
    public function run($connection = null)
    {
        $settings = [
            ['key' => 'company_name', 'value' => '', 'type' => 'string', 'created_at' => now(), 'updated_at' => now()],
        ];

        $db = $connection ? DB::connection($connection) : DB::connection();

        foreach ($settings as $setting) {
            $db->table('settings')->updateOrInsert(['key' => $setting['key']], $setting);
        }
    }
}
