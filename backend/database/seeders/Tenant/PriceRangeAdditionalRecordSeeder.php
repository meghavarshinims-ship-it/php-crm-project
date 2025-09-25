<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\PriceRange;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class PriceRangeAdditionalRecordSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $ranges = [
            ['$0-10,000'],
            ['$10,000-50,000'],
            ['$50,000-100,000'],
            ['$100,000-250,000'],
        ];

        $data = array_map(fn($range) => ['range' => $range[0], 'created_at' => now(), 'updated_at' => now()], $ranges);

        PriceRange::insert($data);
    }
}
