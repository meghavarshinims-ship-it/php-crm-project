<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
class ProductTypeCategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $now = Carbon::now();

        $categories = [
            'Townhomes',
            'Condos/Apartments',
            'Villas',
            'Duplex / Twin Homes',
        ];

        foreach ($categories as $category) {
            DB::table('product_type_categories')->updateOrInsert(
                ['name' => $category], // Condition to find existing
                [
                    'updated_at' => $now,
                    'created_at' => $now, 
                ]
            );
        }
    }
}
