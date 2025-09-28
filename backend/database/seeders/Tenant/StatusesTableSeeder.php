<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
class StatusesTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $now = Carbon::now();

        $statuses = [
            'Released',
            'Coming soon',
            'Development',
            'Completed',
        ];

        foreach ($statuses as $status) {
            DB::table('statuses')->updateOrInsert(
                ['status' => $status],
                [
                'created_at' => $now,
                'updated_at' => $now,
                ]
            );
        }
    }
}
