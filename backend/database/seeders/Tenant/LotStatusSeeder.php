<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\LotStatus;
use Illuminate\Database\Seeder;

class LotStatusSeeder extends Seeder
{
    public function run(): void
    {
        $lotStatuses = [
            [
                'name' => 'Available',
                'slug' => 'available',
                'color' => '#10B981', // Green
                'sort_order' => 1,
                'is_active' => true,
                'description' => 'Lot is available for purchase'
            ],
            [
                'name' => 'Reserved',
                'slug' => 'reserved',
                'color' => '#F59E0B', // Amber
                'sort_order' => 2,
                'is_active' => true,
                'description' => 'Lot is reserved but not yet under contract'
            ],
            [
                'name' => 'Under Contract',
                'slug' => 'under-contract',
                'color' => '#8B5CF6', // Violet
                'sort_order' => 3,
                'is_active' => true,
                'description' => 'Lot is under contract with a buyer'
            ],
            [
                'name' => 'Sold',
                'slug' => 'sold',
                'color' => '#6B7280', // Gray
                'sort_order' => 4,
                'is_active' => true,
                'description' => 'Lot has been sold'
            ],
            [
                'name' => 'Hold',
                'slug' => 'hold',
                'color' => '#EF4444', // Red
                'sort_order' => 5,
                'is_active' => true,
                'description' => 'Lot is on hold and not available for sale'
            ],
            [
                'name' => 'Construction Started',
                'slug' => 'construction-started',
                'color' => '#3B82F6', // Blue
                'sort_order' => 6,
                'is_active' => true,
                'description' => 'Construction has started on the lot'
            ]
        ];

        foreach ($lotStatuses as $status) {
            LotStatus::updateOrCreate($status);
        }

        $this->command->info('Lot statuses seeded successfully.');
    }
}