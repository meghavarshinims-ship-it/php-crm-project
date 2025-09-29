<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\HomeDesignStatus;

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

        foreach ($statuses as $name) {
            HomeDesignStatus::updateOrCreate([
                'name' => $name,
            ]);
        }
    }
}
