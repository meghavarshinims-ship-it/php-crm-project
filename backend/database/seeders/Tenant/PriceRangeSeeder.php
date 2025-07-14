<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\PriceRange;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class PriceRangeSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $ranges = [
            ['$250,000-300,000'],
            ['$300,000-400,000'],
            ['$400,000-500,000'],
            ['$500,000-600,000'],
            ['$600,000-700,000'],
            ['$700,000-800,000'],
            ['$800,000-900,000'],
            ['$900,000-1,000,000'],
            ['$1,000,000-1,100,000'],
            ['$1,100,000-1,200,000'],
            ['$1,200,000-1,300,000'],
            ['$1,300,000-1,400,000'],
            ['$1,400,000-1,500,000'],
        ];

        $data = array_map(fn($range) => ['range' => $range[0], 'created_at' => now(), 'updated_at' => now()], $ranges);

        PriceRange::insert($data);
    }
}
