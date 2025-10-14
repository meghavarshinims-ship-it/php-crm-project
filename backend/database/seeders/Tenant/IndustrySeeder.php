<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\Industry;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class IndustrySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $industries = [
            ['Aviation'],
            ['Business Operations'],
            ['Civil Engineering'],
            ['Construction'],
            ['Distributions'],
            ['E commerce'],
            ['Energy & Gas'],
            ['Engineering & Construction'],
            ['Educational Sector'],
            ['Finance'],
            ['Health Care'],
            ['Logistics'],
            ['Manufacturing'],
            ['NGO'],
            ['Real Estate'],
            ['Retail'],
            ['Software & Internet'],
            ['Transport'],
            ['Trading'],
            ['Warehouse'],
            ['Others'],
        ];

        $data = array_map(fn($industry) => ['name' => $industry[0], 'created_at' => now(), 'updated_at' => now()], $industries);

        Industry::insert($data);
    }
}
