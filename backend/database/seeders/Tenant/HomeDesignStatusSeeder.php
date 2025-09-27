<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
class HomeDesignStatusSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $statuses = [
            'Active',
            'Inactive',
            'Coming Soon',
        ];

        $now = Carbon::now();

        foreach ($statuses as $status) {
            DB::table('home_design_status')->updateOrInsert(
                ['name' => $status],
                ['updated_at' => $now, 'created_at' => $now]
            );
        }
    }
}
