<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\HomeRequirement;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class HomeRequirementSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $homeReqirements = [
            ['1 Bedroom'],
            ['2 Bedroom'],
            ['3 Bedroom'],
            ['4 Bedroom'],
            ['5 Bedroom'],
            ['6 Bedroom'],
            ['7 Bedroom'],
            ['8 Bedroom'],

            ['1 Kitchen'],
            ['2 Kitchen'],
            ['3 Kitchen'],
            ['4 Kitchen'],
        ];

        $data = array_map(fn($homeReqirement) => ['name' => $homeReqirement[0], 'created_at' => now(), 'updated_at' => now()], $homeReqirements);

        HomeRequirement::insert($data);
    }
}
