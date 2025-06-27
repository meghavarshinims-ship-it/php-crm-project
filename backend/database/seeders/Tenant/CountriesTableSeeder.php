<?php
namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CountriesTableSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('countries')->insert([
            ['name' => 'India', 'iso_code' => 'IN'],
            ['name' => 'United Arab Emirates', 'iso_code' => 'AE'],
        ]);
    }
}
